import { onRequestGet, onRequestPost } from "../../../../functions/api/admin/posts";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const GET = pagesFunction(onRequestGet);
export const POST = pagesFunction(onRequestPost);
