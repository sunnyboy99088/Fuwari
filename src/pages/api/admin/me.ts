import { onRequestGet } from "../../../../functions/api/admin/me";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
