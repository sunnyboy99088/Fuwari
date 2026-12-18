import { onRequestGet } from "../../../functions/api/search";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
