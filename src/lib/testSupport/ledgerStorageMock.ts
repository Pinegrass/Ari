/** Existing local-store behavior tests use this plaintext test double; the
 * encrypted commit protocol has its own focused tests and HTTP bridge test. */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const AsyncStorage = require('@react-native-async-storage/async-storage').default;
const rowKey = (account: string | null) => account ? `ari_txn_store_v1:${account}` : 'ari_txn_store_v1';
const metaKey = (account: string | null) => account ? `ari_txn_store_meta_v1:${account}` : 'ari_txn_store_meta_v1';
export const ledgerStorage = {
  async read<T>(account: string | null) {
    const [rows, meta] = await Promise.all([
      AsyncStorage.getItem(rowKey(account)), AsyncStorage.getItem(metaKey(account)),
    ]);
    return { rows: rows ? JSON.parse(rows) as T[] : [],
      meta: meta ? JSON.parse(meta) : { seeded: false, changeCursor: 0 } };
  },
  async write<T>(account: string | null, snapshot: { rows: T[]; meta: unknown }) {
    await AsyncStorage.setItem(rowKey(account), JSON.stringify(snapshot.rows));
    await AsyncStorage.setItem(metaKey(account), JSON.stringify(snapshot.meta));
  },
  async eraseDeletedAccount(account: string) {
    await AsyncStorage.setItem(`ari_account_deleted_v1:${account}`, '1');
    await this.clear(account);
  },
  async clear(account: string | null) {
    await AsyncStorage.removeItem(rowKey(account));
    await AsyncStorage.removeItem(metaKey(account));
  },
};
