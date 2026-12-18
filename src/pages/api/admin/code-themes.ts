import { onRequestGet, onRequestPost, onRequestPut, onRequestDelete } from "../../../../functions/api/admin/code-themes";
import { pagesFunction } from "../../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
export const POST = pagesFunction(onRequestPost);
export const PUT = pagesFunction(onRequestPut);
export const DELETE = pagesFunction(onRequestDelete);
