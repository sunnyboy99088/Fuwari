import { onRequestPost } from "../../../../functions/api/admin/upload";
import { pagesFunction } from "../../../utils/pages-function-adapter";
export const POST = pagesFunction(onRequestPost);
