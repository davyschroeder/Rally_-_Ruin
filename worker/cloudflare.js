import {serve} from './index.js';

// Workers Static Assets serves matching files before this handler runs.
// The room API uses the same D1 binding and command log as the private build.
export default {
 fetch(request,env){
  return serve(request,env,()=>null)
 }
};
