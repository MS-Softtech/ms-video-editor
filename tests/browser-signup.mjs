// CI-only SMTP substitute: read the email emitted by Laravel's test log mailer.
// Production refuses log/array mail transports for verification.
import {readFile} from 'node:fs/promises';
export async function verifySignup(page,email){
 await page.getByRole('heading',{name:'Verify your email',exact:true}).waitFor();
 let code;
 for(let i=0;i<30&&!code;i++){
  const log=await readFile('storage/logs/laravel.log','utf8').catch(()=>'');
  const pos=log.lastIndexOf('To: '+email);
  if(pos>=0)code=log.slice(pos).match(/verification code:\s*(\d{6})/i)?.[1];
  if(!code)await new Promise(r=>setTimeout(r,100));
 }
 if(!code)throw Error('Verification message not found in the CI mail log.');
 await page.locator('input[name=code]').fill(code);
 await page.getByRole('button',{name:'Verify & activate',exact:true}).click();
 await page.getByRole('button',{name:'+ New project',exact:true}).waitFor();
}
