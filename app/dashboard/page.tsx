import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Task } from '@/lib/types'
import TaskList from './task-list'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Belt-and-suspenders: middleware already protects this route.
  if (!user) {
    redirect('/login')
  }

  const { data } = await supabase
    .from('tasks')
    .select('id, title, status, created_at, user_id')
    .order('created_at', { ascending: false })

  const initialTasks: Task[] = data ?? []

  return (
    <TaskList
      initialTasks={initialTasks}
      userId={user.id}
      userEmail={user.email ?? ''}
    />
  )
}
