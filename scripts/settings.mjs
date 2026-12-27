export function getConfig(env=process.env){
 const url=env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/,'')
 const key=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
 if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))
   throw new Error('Check the project URL and publishable key in your environment.')
 return {url,key}
}
