import { onRequestPost } from "../../../../functions/api/admin/logout";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const POST = pagesFunction(onRequestPost);
