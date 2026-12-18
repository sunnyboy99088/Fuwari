import { onRequestGet, onRequestPost, onRequestDelete } from "../../../../functions/api/admin/taxonomy";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
export const POST = pagesFunction(onRequestPost);
export const DELETE = pagesFunction(onRequestDelete);
