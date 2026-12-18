import { onRequestPost } from "../../../../functions/api/admin/setup";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const POST = pagesFunction(onRequestPost);
