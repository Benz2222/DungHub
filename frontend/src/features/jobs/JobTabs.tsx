import { NavLink } from 'react-router'

export function JobTabs() {
  return (
    <nav className="tabs" aria-label="Mục của trang Xin việc">
      <NavLink to="/xin-viec" end>Đơn</NavLink>
      <NavLink to="/xin-viec/cau-hoi">Câu hỏi</NavLink>
      <NavLink to="/xin-viec/cv">CV</NavLink>
    </nav>
  )
}
