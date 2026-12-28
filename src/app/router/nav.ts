import { BarChart3, BookOpen, ClipboardCheck, FolderOpen, LayoutDashboard, Puzzle, Terminal, Users } from 'lucide-react'

export const navItems = [
  { path: '/', label: 'Tổng quan', icon: LayoutDashboard },
  { path: '/lessons', label: 'Bài giảng', icon: BookOpen },
  { path: '/activities', label: 'Hoạt động', icon: Puzzle },
  { path: '/classes', label: 'Lớp học', icon: Users },
  { path: '/assessments', label: 'Kiểm tra', icon: ClipboardCheck },
  { path: '/media', label: 'Thư viện tài nguyên', icon: FolderOpen },
  { path: '/tools', label: 'Công cụ Tin học', icon: Terminal },
  { path: '/analytics', label: 'Thống kê', icon: BarChart3 },
]
