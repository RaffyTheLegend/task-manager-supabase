import { redirect } from 'next/navigation'

export default function Home() {
  // Middleware enforces auth; unauthenticated users are bounced to /login.
  redirect('/dashboard')
}
