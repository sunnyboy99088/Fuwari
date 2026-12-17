import { Env, json, requireAdmin } from "../_lib";
export const onRequestGet: PagesFunction<Env> = async ({request,env}) => {
 const admin=await requireAdmin(request,env); return admin?json({authenticated:true,username:admin.username}):json({authenticated:false},401);
};
