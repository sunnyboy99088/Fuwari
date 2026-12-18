import { onRequestGet } from "../../../functions/api/media";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
