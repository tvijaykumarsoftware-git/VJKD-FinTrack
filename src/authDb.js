import { useDb } from './store';
// non-hook accessor: reads current doc via a one-off store subscription-free getter
import * as store from './store';
export const getDbSnapshot = () => store.__get();
export { useDb };
