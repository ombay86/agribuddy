import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import pg from 'pg';
import { config } from '../config/env.js';
import { initialSeedData } from './seedData.js';
import { buildDemoSamplesForUser } from './demoSampleData.js';
import {
  protectUserForStorage,
  hydrateUserFromStorage,
  isHashedPin,
  isEncryptedField
} from '../utils/crypto.js';

const { Pool } = pg;

const IS_VERCEL = !!process.env.VERCEL;
const DATA_DIR = IS_VERCEL ? path.resolve(os.tmpdir(), 'agribuddy_data') : path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'local_db.json');

export class DatabaseManager {
  private dataDir: string;
  private dbFile: string;
  private cache: Record<string, any[]> = {};
  private pool: pg.Pool | null = null;
  public isPostgresActive: boolean = false;
  public lastPostgresError: string = '';

  constructor() {
    this.dataDir = DATA_DIR;
    this.dbFile = DB_FILE;
    this.ensureInitialized();
    this.cache = this.readFromDisk();
    this.sanitizeFarmlandsInDb();
    this.encryptExistingUsersInDb();
  }

  private ensureInitialized() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      if (!fs.existsSync(this.dbFile)) {
        // Coba salin dari data/local_db.json jika ada di root proyek
        const sourceFile = path.resolve(process.cwd(), 'data', 'local_db.json');
        if (fs.existsSync(sourceFile)) {
          fs.copyFileSync(sourceFile, this.dbFile);
        } else {
          fs.writeFileSync(this.dbFile, JSON.stringify(initialSeedData, null, 2), 'utf-8');
        }
      }
    } catch (err: any) {
      // Lingkungan serverless Vercel (read-only filesystem)
      console.warn('Catatan filesystem lokal:', err?.message || err);
    }
  }

  private readFromDisk(): Record<string, any[]> {
    try {
      if (fs.existsSync(this.dbFile)) {
        const content = fs.readFileSync(this.dbFile, 'utf-8');
        const parsed = JSON.parse(content);
        if (parsed && Array.isArray(parsed.farmlands) && parsed.farmlands.length > 0) {
          return parsed;
        }
      }
      return JSON.parse(JSON.stringify(initialSeedData));
    } catch (err) {
      console.warn('Menggunakan data benih in-memory terkompilasi.');
      return JSON.parse(JSON.stringify(initialSeedData));
    }
  }

  private saveToDisk(data: Record<string, any[]>): void {
    try {
      fs.writeFileSync(this.dbFile, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      // Pada Vercel Serverless, kegagalan penulisan disk lokal diabaikan karena data tersimpan permanen di Neon PostgreSQL
    }
  }

  /**
   * Menginisialisasi koneksi PostgreSQL jika DATABASE_URL tersedia.
   * Membuat tabel agribuddy_records dan secara otomatis melakukan seed data dari local_db.json
   * bila database masih kosong, sehingga data akun dan usahatani langsung tersedia di server cloud.
   */
  public async initPostgres(): Promise<void> {
    const dbUrl = config.databaseUrl;
    if (!dbUrl) {
      console.log('DATABASE_URL belum diatur. Menggunakan database file lokal (data/local_db.json).');
      return;
    }

    try {
      console.log('Menghubungkan ke database PostgreSQL...');
      this.pool = new Pool({
        connectionString: dbUrl,
        ssl: dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1') ? false : { rejectUnauthorized: false },
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        query_timeout: 15000,
        statement_timeout: 15000
      });

      const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
        Promise.race([
          promise,
          new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`Timeout (${ms}ms) saat ${label}`)), ms))
        ]);

      const client = await withTimeout(this.pool.connect(), 10000, 'koneksi PostgreSQL');
      console.log('Berhasil terhubung ke PostgreSQL!');

      // Buat tabel penyimpanan permanen jika belum ada
      await withTimeout(client.query(`
        CREATE TABLE IF NOT EXISTS agribuddy_records (
          collection VARCHAR(64) NOT NULL,
          id VARCHAR(128) NOT NULL,
          data JSONB NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (collection, id)
        );
        CREATE INDEX IF NOT EXISTS idx_agribuddy_collection ON agribuddy_records(collection);
      `), 8000, 'membuat tabel');

      // Cek apakah sudah ada data di PostgreSQL
      const countRes = await withTimeout(client.query('SELECT COUNT(*) FROM agribuddy_records'), 8000, 'menghitung record');
      const count = parseInt(countRes.rows[0].count, 10);

      if (count === 0) {
        console.log('Database PostgreSQL masih kosong. Melakukan seeding data awal dari local_db.json...');
        const diskData = this.readFromDisk();
        let insertedCount = 0;

        for (const [colName, items] of Object.entries(diskData)) {
          if (Array.isArray(items)) {
            for (const item of items) {
              if (item && item.id) {
                await client.query(
                  `INSERT INTO agribuddy_records (collection, id, data) 
                   VALUES ($1, $2, $3)
                   ON CONFLICT (collection, id) DO UPDATE SET data = $3, updated_at = CURRENT_TIMESTAMP`,
                  [colName, item.id, JSON.stringify(item)]
                );
                insertedCount++;
              }
            }
          }
        }
        console.log(`Berhasil men-seed ${insertedCount} record akun, sawah, dan inventaris ke PostgreSQL!`);
      } else {
        console.log(`Memuat ${count} record dari PostgreSQL per koleksi secara bertahap...`);
        const colsRes = await withTimeout(
          client.query('SELECT DISTINCT collection FROM agribuddy_records'),
          8000,
          'membaca daftar koleksi'
        );
        const loaded: Record<string, any[]> = { ...this.cache };
        for (const colRow of colsRes.rows) {
          const colName = colRow.collection;
          try {
            const rowsRes = await withTimeout(
              client.query('SELECT id, data FROM agribuddy_records WHERE collection = $1', [colName]),
              10000,
              `memuat koleksi ${colName}`
            );
            loaded[colName] = rowsRes.rows.map((r: any) => r.data);
          } catch (colErr: any) {
            console.warn(`Lewati sinkronisasi koleksi [${colName}]:`, colErr?.message || colErr);
          }
        }
        this.cache = loaded;
        this.saveToDisk(this.cache); // Sinkronkan ke disk lokal
        console.log('Sinkronisasi PostgreSQL ke cache selesai.');
      }

      client.release();
      this.isPostgresActive = true;
      this.sanitizeFarmlandsInDb();
      this.encryptExistingUsersInDb();
    } catch (err: any) {
      this.lastPostgresError = err?.message || String(err);
      console.error('Gagal inisialisasi PostgreSQL:', this.lastPostgresError);
      console.log('Beroperasi menggunakan file lokal / in-memory seed data.');
    }
  }

  private sanitizeFarmlandsInDb(): void {
    const farmlands = this.cache['farmlands'] || [];
    let updatedCount = 0;
    const isJoko = (uid: string) => uid === 'usr_petani' || uid === 'usr_001' || uid === 'pak_joko';

    for (const farm of farmlands) {
      if (!farm || !farm.collaborators || !Array.isArray(farm.collaborators)) continue;
      const farmUserId = farm.user_id ? String(farm.user_id).toLowerCase().trim() : '';
      const ownerName = (farm.owner_name || (isJoko(farmUserId) ? 'Pak Joko' : '')).toLowerCase().trim();

      const seenUserIds = new Set<string>();
      const seenNames = new Set<string>();

      if (farmUserId) {
        seenUserIds.add(farmUserId);
        if (isJoko(farmUserId)) {
          seenUserIds.add('usr_petani');
          seenUserIds.add('usr_001');
          seenUserIds.add('pak_joko');
        }
      }
      if (ownerName) {
        seenNames.add(ownerName);
      }

      const filtered: any[] = [];
      for (const c of farm.collaborators) {
        if (!c) continue;
        const cUserId = c.user_id ? String(c.user_id).toLowerCase().trim() : '';
        const cName = (c.name || '').toLowerCase().trim();
        const cRole = (c.role || '').toLowerCase();
        const cUsername = (c.username || '').toLowerCase().trim().replace(/^@/, '');

        // 1. Role menandakan pemilik
        if (cRole.includes('pemilik') || cRole.includes('pengelola utama')) continue;

        // 2. User ID cocok dengan pemilik atau akun yang sudah muncul
        if (cUserId) {
          if (seenUserIds.has(cUserId)) continue;
          if (isJoko(farmUserId) && isJoko(cUserId)) continue;
        }

        // 3. Nama / Username cocok dengan pemilik atau akun yang sudah muncul
        if (cName) {
          if (seenNames.has(cName)) continue;
          if (ownerName && (cName === ownerName || cName.includes(ownerName) || ownerName.includes(cName))) continue;
          if (isJoko(farmUserId) && cName.includes('joko')) continue;
        }
        if (cUsername) {
          if (seenNames.has(cUsername) || seenUserIds.has(cUsername)) continue;
        }

        if (cUserId) seenUserIds.add(cUserId);
        if (cName) seenNames.add(cName);
        if (cUsername) {
          seenNames.add(cUsername);
          seenUserIds.add(cUsername);
        }

        filtered.push(c);
      }

      if (filtered.length !== farm.collaborators.length) {
        farm.collaborators = filtered;
        updatedCount++;
        if (this.isPostgresActive && this.pool) {
          this.pool.query(
            `UPDATE agribuddy_records SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE collection = 'farmlands' AND id = $2`,
            [JSON.stringify(farm), farm.id]
          ).catch(e => console.error(`Error updating farm ${farm.id} in PG:`, e));
        }
      }
    }

    if (updatedCount > 0) {
      this.saveToDisk(this.cache);
      console.log(`Sanitasi otomatis database: ${updatedCount} lahan berhasil dibersihkan dari duplikasi pengelola lahan.`);
    }
  }

  /**
   * Migrasi otomatis: pastikan seluruh rekaman user di disk & PostgreSQL sudah
   * menggunakan hashing PIN (scrypt) dan enkripsi field sensitif (AES-256-GCM).
   */
  private encryptExistingUsersInDb(): void {
    const users = this.cache['users'] || [];
    let migratedCount = 0;

    for (let i = 0; i < users.length; i++) {
      const u = users[i];
      if (!u || typeof u !== 'object') continue;
      const needsPinHash = typeof u.pin === 'string' && u.pin.trim() !== '' && !isHashedPin(u.pin);
      const needsPhoneEnc = typeof u.phone_number === 'string' && u.phone_number.trim() !== '' && !isEncryptedField(u.phone_number);
      const needsWaEnc = typeof u.whatsapp_number === 'string' && u.whatsapp_number.trim() !== '' && !isEncryptedField(u.whatsapp_number);
      const needsAddrEnc = typeof u.address === 'string' && u.address.trim() !== '' && !isEncryptedField(u.address);
      const needsApiKeyEnc = typeof u.gemini_api_key === 'string' && u.gemini_api_key.trim() !== '' && !isEncryptedField(u.gemini_api_key);

      if (needsPinHash || needsPhoneEnc || needsWaEnc || needsAddrEnc || needsApiKeyEnc || u.encryption_version !== 'v1-aes256gcm-scrypt') {
        const protectedUser = protectUserForStorage(u);
        users[i] = protectedUser;
        migratedCount++;

        if (this.isPostgresActive && this.pool && protectedUser.id) {
          this.pool.query(
            `UPDATE agribuddy_records SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE collection = 'users' AND id = $2`,
            [JSON.stringify(protectedUser), protectedUser.id]
          ).catch(err => console.error(`Gagal enkripsi user ${protectedUser.id} di PG:`, err.message));
        }
      }
    }

    if (migratedCount > 0) {
      this.cache['users'] = users;
      this.saveToDisk(this.cache);
      console.log(`[Security] Migrasi enkripsi selesai: ${migratedCount} akun pengguna diamankan (AES-256-GCM + scrypt).`);
    }
  }

  public readRaw(): Record<string, any[]> {
    return this.cache;
  }

  public saveRaw(data: Record<string, any[]>): void {
    this.cache = data;
    this.saveToDisk(data);
  }

  public getCollection(collectionName: string): any[] {
    const items = this.cache[collectionName] || [];
    if (collectionName === 'users') {
      return items.map((u: any) => hydrateUserFromStorage(u));
    }
    return items;
  }

  public insert(collectionName: string, item: Record<string, any>): any {
    if (!item.id) {
      const prefix = collectionName.substring(0, 3);
      item.id = `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
    }
    if (!item.created_at) {
      item.created_at = new Date().toISOString();
    }

    const storedItem = collectionName === 'users' ? protectUserForStorage(item) : item;

    if (!this.cache[collectionName]) {
      this.cache[collectionName] = [];
    }
    this.cache[collectionName].push(storedItem);
    this.saveToDisk(this.cache);

    // Persistensi asinkron ke PostgreSQL jika aktif
    if (this.isPostgresActive && this.pool) {
      this.pool.query(
        `INSERT INTO agribuddy_records (collection, id, data) 
         VALUES ($1, $2, $3)
         ON CONFLICT (collection, id) DO UPDATE SET data = $3, updated_at = CURRENT_TIMESTAMP`,
        [collectionName, storedItem.id, JSON.stringify(storedItem)]
      ).catch(err => {
        console.error(`Gagal menyimpan ke PostgreSQL [${collectionName}]:`, err.message);
      });
    }

    return collectionName === 'users' ? hydrateUserFromStorage(storedItem) : storedItem;
  }

  public update(collectionName: string, itemId: string, updates: Record<string, any>): any | null {
    const items = this.cache[collectionName] || [];
    const index = items.findIndex((i: any) => i.id === itemId);

    if (index !== -1) {
      const cleanUpdates = { ...updates };
      if (collectionName === 'users') {
        // Jangan timpa hash PIN lama jika form mengirim PIN kosong
        if (cleanUpdates.pin === '' || cleanUpdates.pin === undefined || cleanUpdates.pin === null) {
          delete cleanUpdates.pin;
        }
        delete cleanUpdates.has_pin;
      }

      const baseItem = collectionName === 'users' ? hydrateUserFromStorage(items[index]) : items[index];
      const mergedItem = {
        ...baseItem,
        ...cleanUpdates,
        updated_at: new Date().toISOString()
      };
      const storedItem = collectionName === 'users' ? protectUserForStorage(mergedItem) : mergedItem;

      items[index] = storedItem;
      this.cache[collectionName] = items;
      this.saveToDisk(this.cache);

      // Persistensi asinkron ke PostgreSQL jika aktif
      if (this.isPostgresActive && this.pool) {
        this.pool.query(
          `INSERT INTO agribuddy_records (collection, id, data) 
           VALUES ($1, $2, $3)
           ON CONFLICT (collection, id) DO UPDATE SET data = $3, updated_at = CURRENT_TIMESTAMP`,
          [collectionName, itemId, JSON.stringify(storedItem)]
        ).catch(err => {
          console.error(`Gagal update ke PostgreSQL [${collectionName}/${itemId}]:`, err.message);
        });
      }

      return collectionName === 'users' ? hydrateUserFromStorage(storedItem) : storedItem;
    }
    return null;
  }

  public delete(collectionName: string, itemId: string): boolean {
    const items = this.cache[collectionName] || [];
    const initialLen = items.length;
    const filtered = items.filter((i: any) => i.id !== itemId);

    if (filtered.length < initialLen) {
      this.cache[collectionName] = filtered;
      this.saveToDisk(this.cache);

      // Hapus dari PostgreSQL jika aktif
      if (this.isPostgresActive && this.pool) {
        this.pool.query(
          `DELETE FROM agribuddy_records WHERE collection = $1 AND id = $2`,
          [collectionName, itemId]
        ).catch(err => {
          console.error(`Gagal delete di PostgreSQL [${collectionName}/${itemId}]:`, err.message);
        });
      }

      return true;
    }
    return false;
  }

  public isDummyUserId(userId?: string): boolean {
    if (!userId) return false;
    const clean = String(userId).trim().toLowerCase();
    const dummyIds = new Set([
      'usr_petani',
      'usr_001',
      'usr_traktor',
      'usr_pengairan',
      'usr_cangkul',
      'usr_distributor',
      'usr_agen'
    ]);
    return dummyIds.has(clean);
  }

  /**
   * Mereset seluruh data milik akun dummy/uji coba kembali ke kondisi awal (initialSeedData)
   * setiap kali pengguna login ulang, tanpa menyentuh data akun pengguna asli yang mendaftar mandiri.
   */
  public resetDummyUserData(userId: string): { reset: boolean; collections_reset: string[] } {
    if (!this.isDummyUserId(userId)) {
      return { reset: false, collections_reset: [] };
    }

    const cleanId = String(userId).trim();
    const matchIds =
      cleanId === 'usr_petani' || cleanId === 'usr_001'
        ? new Set(['usr_petani', 'usr_001'])
        : new Set([cleanId]);

    const belongsToDummy = (col: string, item: any): boolean => {
      if (!item) return false;
      if (col === 'users') return matchIds.has(String(item.id || ''));
      if (col === 'ecosystem_services') return matchIds.has(String(item.provider_id || ''));
      if (col === 'notifications') {
        return matchIds.has(String(item.user_id || '')) || matchIds.has(String(item.from_user_id || ''));
      }
      if (item.user_id && matchIds.has(String(item.user_id))) return true;
      // Legacy records tanpa user_id pada koleksi milik Pak Joko
      if (!item.user_id && matchIds.has('usr_petani') && (col === 'inventory' || col === 'harvests')) {
        return true;
      }
      return false;
    };

    const targetCollections = [
      'users',
      'farmlands',
      'farm_plans',
      'farm_plan_history',
      'inventory',
      'harvests',
      'ecosystem_services',
      'notifications',
      'ai_chat_sessions'
    ];

    const resetCols: string[] = [];

    for (const col of targetCollections) {
      const currentItems = Array.isArray(this.cache[col]) ? this.cache[col] : [];
      const removedIds: string[] = [];
      const keptItems = currentItems.filter((item: any) => {
        if (belongsToDummy(col, item)) {
          if (item?.id) removedIds.push(item.id);
          return false;
        }
        return true;
      });

      const seedSource = Array.isArray((initialSeedData as any)[col]) ? (initialSeedData as any)[col] : [];
      const baseRestored = seedSource
        .filter((item: any) => belongsToDummy(col, item))
        .map((item: any) => JSON.parse(JSON.stringify(item)));

      const demoExtrasMap = buildDemoSamplesForUser(cleanId);
      const extraSamples = Array.isArray(demoExtrasMap[col]) ? demoExtrasMap[col] : [];

      // Gabungkan seed dasar + sampel lengkap demo secara unik berdasarkan id
      const restoredById = new Map<string, any>();
      for (const item of [...baseRestored, ...extraSamples]) {
        if (item?.id && !restoredById.has(item.id)) {
          restoredById.set(item.id, item);
        }
      }
      const restoredItems = Array.from(restoredById.values());

      this.cache[col] = [...keptItems, ...restoredItems];
      resetCols.push(col);

      // Sinkronkan ke PostgreSQL jika aktif
      if (this.isPostgresActive && this.pool) {
        for (const remId of removedIds) {
          this.pool.query(
            `DELETE FROM agribuddy_records WHERE collection = $1 AND id = $2`,
            [col, remId]
          ).catch(() => {});
        }
        for (const item of restoredItems) {
          if (item?.id) {
            this.pool.query(
              `INSERT INTO agribuddy_records (collection, id, data)
               VALUES ($1, $2, $3)
               ON CONFLICT (collection, id) DO UPDATE SET data = $3, updated_at = CURRENT_TIMESTAMP`,
              [col, item.id, JSON.stringify(item)]
            ).catch(() => {});
          }
        }
      }
    }

    this.sanitizeFarmlandsInDb();
    this.encryptExistingUsersInDb();
    this.saveToDisk(this.cache);
    console.log(`[Demo Reset] Data akun uji coba "${cleanId}" berhasil direset ke kondisi awal.`);
    return { reset: true, collections_reset: resetCols };
  }
}

export const db = new DatabaseManager();
