import { onRequestGet, onRequestPut, onRequestDelete, onRequestPatch } from "../../../../../functions/api/admin/posts/[id]";
import { pagesFunction } from "../../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
export const PUT = pagesFunction(onRequestPut);
export const DELETE = pagesFunction(onRequestDelete);
export const PATCH = pagesFunction(onRequestPatch);
