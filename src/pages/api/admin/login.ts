import { onRequestPost } from "../../../../functions/api/admin/login";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const POST = pagesFunction(onRequestPost);
