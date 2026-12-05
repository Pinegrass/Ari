import { markAccountDeleted } from '../accountStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  dismissNudgeForUser,
  isNudgeRecentlyDismissed,
  nudgeDismissalStorageKey,
  NUDGE_DISMISSAL_MS, eraseDeletedAccountDismissals,
} from '../nudgeDismissals';

const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({ __esModule: true, default: {
 getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
 setItem: jest.fn(async (key: string, value: string) => { mockStore.set(key, value); }),
 removeItem: jest.fn(async (key: string) => { mockStore.delete(key); }),
} }));

describe('account-scoped nudge dismissals', () => {
  beforeEach(() => {
    jest.clearAllMocks(); mockStore.clear();
  });

  it('stores multiple dismissals under the current account only', async () => {

    await dismissNudgeForUser('user-a', 'first', 1_000);
    await dismissNudgeForUser('user-a', 'second', 2_000);

    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
      nudgeDismissalStorageKey('user-a'),
      JSON.stringify({ second: 2_000, first: 1_000 }),
    );
    expect(nudgeDismissalStorageKey('user-a')).not.toBe(nudgeDismissalStorageKey('user-b'));
  });

  it('recognizes an active dismissal and expires it after 24 hours', async () => {
    mockStore.set(nudgeDismissalStorageKey('user-a'), JSON.stringify({current: 10_000}));

    await expect(isNudgeRecentlyDismissed('user-a', 'current', 10_001)).resolves.toBe(true);
    await expect(
      isNudgeRecentlyDismissed('user-a', 'current', 10_000 + NUDGE_DISMISSAL_MS),
    ).resolves.toBe(false);
  });

  it('ignores malformed stored state', async () => {
    mockStore.set(nudgeDismissalStorageKey('user-a'), '{not-json');

    await expect(isNudgeRecentlyDismissed('user-a', 'current')).resolves.toBe(false);
  });
});

it('preserves other accounts and rejects future writes for a confirmed deleted owner', async () => {
 await dismissNudgeForUser('user-a', 'nudge', 1000);
 await dismissNudgeForUser('user-b', 'nudge', 1000);
 await markAccountDeleted('user-a');
 await eraseDeletedAccountDismissals('user-a');
 expect(await isNudgeRecentlyDismissed('user-b', 'nudge', 1001)).toBe(true);
 expect(await isNudgeRecentlyDismissed('user-a', 'nudge', 1001)).toBe(false);
 await expect(dismissNudgeForUser('user-a', 'late', 1002)).rejects.toThrow('deleted');
});
