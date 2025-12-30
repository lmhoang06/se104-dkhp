"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  Users,
  UserPlus,
  Loader2, 
  AlertCircle,
  Edit,
  ChevronUp,
  ChevronDown,
  X,
  Save,
  Tag,
  Trash2,
} from "lucide-react"

import {
  setRouter,
  getClientAuthService,
  getAuthenticatedFetch,
} from "@/lib/auth/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// Types
type Nganh = {
  maNganh: string
  tenNganh: string
  khoa: {
    maKhoa: string
    tenKhoa: string
  } | null
}

type DoiTuong = {
  maDoiTuong: string
  tenDoiTuong: string
  tiLeGiamHocPhi: number
}

type XaPhuong = {
  maXaPhuong: string
  tenXaPhuong: string
  vungSauVungXa: boolean
  tinhThanh: {
    maTinhThanh: string
    tenTinhThanh: string
  } | null
}

type SinhVien = {
  maSinhVien: string
  maNguoiDung: string
  hoTen: string
  gioiTinh: number
  tenDangNhap: string
  nganh: Nganh | null
  doiTuong: DoiTuong | null
  xaPhuongQueQuan: {
    maXaPhuong: string
    tenXaPhuong: string
    tinhThanh: {
      maTinhThanh: string
      tenTinhThanh: string
    } | null
  } | null
}

type SinhVienDetail = SinhVien & {
  maVaiTro: string
  maNganh: string
  maDoiTuong: string | null
  maXaPhuongQueQuan: string
}

type ViewType = "danh-sach" | "them-moi" | "quan-ly-doi-tuong"
type SortOrder = "asc" | "desc"
type SortField = "maSinhVien" | "hoTen" | "maNganh"
type DoiTuongSortField = "maDoiTuong" | "tenDoiTuong" | "tiLeGiamHocPhi"

// Form state type
type FormData = {
  hoTen: string
  gioiTinh: number
  maVaiTro: string
  tenDangNhap: string
  matKhau: string
  maSinhVien: string
  maNganh: string
  maDoiTuong: string
  maXaPhuongQueQuan: string
}

type DoiTuongFormData = {
  maDoiTuong: string
  tenDoiTuong: string
  tiLeGiamHocPhi: number | ""
}

const GIOI_TINH_OPTIONS = [
  { value: 0, label: "Nam" },
  { value: 1, label: "Nữ" },
  { value: 2, label: "Khác" },
]

const getGioiTinhLabel = (value: number) => {
  return GIOI_TINH_OPTIONS.find(o => o.value === value)?.label ?? "Không xác định"
}

export default function QuanLySinhVienPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")
  const [editingStudent, setEditingStudent] = React.useState<SinhVienDetail | null>(null)

  // List data state
  const [students, setStudents] = React.useState<SinhVien[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  // Dropdown data state
  const [nganhList, setNganhList] = React.useState<Nganh[]>([])
  const [doiTuongDropdownList, setDoiTuongDropdownList] = React.useState<DoiTuong[]>([])
  const [xaPhuongList, setXaPhuongList] = React.useState<XaPhuong[]>([])
  const [isLoadingDropdowns, setIsLoadingDropdowns] = React.useState(false)

  // Filter state
  const [filterMaSinhVien, setFilterMaSinhVien] = React.useState("")
  const [filterHoTen, setFilterHoTen] = React.useState("")
  const [filterMaNganh, setFilterMaNganh] = React.useState("")
  const [filterMaDoiTuong, setFilterMaDoiTuong] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<SortField>("maSinhVien")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("asc")

  // Form state
  const [formData, setFormData] = React.useState<FormData>({
    hoTen: "",
    gioiTinh: 0,
    maVaiTro: "SINHVIEN",
    tenDangNhap: "",
    matKhau: "",
    maSinhVien: "",
    maNganh: "",
    maDoiTuong: "",
    maXaPhuongQueQuan: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})

  // XaPhuong search
  const [xaPhuongSearch, setXaPhuongSearch] = React.useState("")

  // DoiTuong management state
  const [doiTuongList, setDoiTuongList] = React.useState<DoiTuong[]>([])
  const [isLoadingDoiTuong, setIsLoadingDoiTuong] = React.useState(true)
  const [doiTuongError, setDoiTuongError] = React.useState<string | null>(null)
  const [editingDoiTuong, setEditingDoiTuong] = React.useState<DoiTuong | null>(null)
  const [doiTuongFormData, setDoiTuongFormData] = React.useState<DoiTuongFormData>({
    maDoiTuong: "",
    tenDoiTuong: "",
    tiLeGiamHocPhi: "",
  })
  const [isSubmittingDoiTuong, setIsSubmittingDoiTuong] = React.useState(false)
  const [doiTuongFormErrors, setDoiTuongFormErrors] = React.useState<Record<string, string>>({})
  const [deletingDoiTuong, setDeletingDoiTuong] = React.useState<DoiTuong | null>(null)
  const [isDeletingDoiTuong, setIsDeletingDoiTuong] = React.useState(false)

  // DoiTuong filter state
  const [filterDoiTuongMaDoiTuong, setFilterDoiTuongMaDoiTuong] = React.useState("")
  const [filterDoiTuongTenDoiTuong, setFilterDoiTuongTenDoiTuong] = React.useState("")

  // DoiTuong sort state
  const [doiTuongSortField, setDoiTuongSortField] = React.useState<DoiTuongSortField>("maDoiTuong")
  const [doiTuongSortOrder, setDoiTuongSortOrder] = React.useState<SortOrder>("asc")

  // Initialize router and check auth
  React.useEffect(() => {
    setRouter(router)
    const checkAuth = async () => {
      try {
        const authService = getClientAuthService()
        const result = await authService.ensureAuthenticated()
        if (result.ok) {
          setIsAuthenticated(true)
        }
      } catch {
        // Handled by auth service
      } finally {
        setIsAuthChecking(false)
      }
    }
    checkAuth()
  }, [router])

  // Fetch students
  const fetchStudents = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const params = new URLSearchParams()
      if (filterMaSinhVien) params.set("maSinhVien", filterMaSinhVien)
      if (filterHoTen) params.set("hoTen", filterHoTen)
      if (filterMaNganh) params.set("maNganh", filterMaNganh)
      if (filterMaDoiTuong) params.set("maDoiTuong", filterMaDoiTuong)
      params.set("sortBy", sortField)
      params.set("order", sortOrder)

      const url = `/api/danh-sach-sinh-vien?${params.toString()}`
      const response = await authenticatedFetch(url)

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách sinh viên")
        return
      }

      const data = await response.json()
      setStudents(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [filterMaSinhVien, filterHoTen, filterMaNganh, filterMaDoiTuong, sortField, sortOrder])

  // Fetch filter dropdowns (ngành and đối tượng) - used for list view filters
  const fetchFilterDropdowns = React.useCallback(async () => {
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const [nganhRes, doiTuongRes] = await Promise.all([
        authenticatedFetch("/api/danh-sach-nganh"),
        authenticatedFetch("/api/danh-sach-doi-tuong"),
      ])

      if (nganhRes.ok) {
        const data = await nganhRes.json()
        setNganhList(data.data ?? [])
      }
      if (doiTuongRes.ok) {
        const data = await doiTuongRes.json()
        setDoiTuongDropdownList(data.data ?? [])
      }
    } catch {
      // Silently fail
    }
  }, [])

  // Fetch all dropdown data including xaPhuong - used for add/edit form
  const fetchDropdowns = React.useCallback(async () => {
    setIsLoadingDropdowns(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const [nganhRes, doiTuongRes, xaPhuongRes] = await Promise.all([
        authenticatedFetch("/api/danh-sach-nganh"),
        authenticatedFetch("/api/danh-sach-doi-tuong"),
        authenticatedFetch(`/api/danh-sach-xa-phuong?search=${encodeURIComponent(xaPhuongSearch)}&limit=100`),
      ])

      if (nganhRes.ok) {
        const data = await nganhRes.json()
        setNganhList(data.data ?? [])
      }
      if (doiTuongRes.ok) {
        const data = await doiTuongRes.json()
        setDoiTuongDropdownList(data.data ?? [])
      }
      if (xaPhuongRes.ok) {
        const data = await xaPhuongRes.json()
        setXaPhuongList(data.data ?? [])
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingDropdowns(false)
    }
  }, [xaPhuongSearch])

  // Fetch xaPhuong with search
  const fetchXaPhuong = React.useCallback(async (search: string) => {
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/danh-sach-xa-phuong?search=${encodeURIComponent(search)}&limit=100`)
      if (response.ok) {
        const data = await response.json()
        setXaPhuongList(data.data ?? [])
      }
    } catch {
      // Silently fail
    }
  }, [])

  // Debounced xaPhuong search
  React.useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (xaPhuongSearch.length >= 2 || xaPhuongSearch === "") {
        fetchXaPhuong(xaPhuongSearch)
      }
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [xaPhuongSearch, fetchXaPhuong])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchStudents()
      fetchFilterDropdowns()
    }
  }, [isAuthenticated, fetchStudents, fetchFilterDropdowns])

  React.useEffect(() => {
    if (isAuthenticated && activeView === "them-moi") {
      fetchDropdowns()
    }
  }, [isAuthenticated, activeView, fetchDropdowns])

  // Fetch DoiTuong list
  const fetchDoiTuongList = React.useCallback(async () => {
    setIsLoadingDoiTuong(true)
    setDoiTuongError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/quan-ly-doi-tuong")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setDoiTuongError(data?.message ?? "Không thể tải danh sách đối tượng")
        return
      }

      const data = await response.json()
      setDoiTuongList(data.data ?? [])
    } catch {
      setDoiTuongError("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingDoiTuong(false)
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated && activeView === "quan-ly-doi-tuong") {
      fetchDoiTuongList()
    }
  }, [isAuthenticated, activeView, fetchDoiTuongList])

  // Handle sort change
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  // Handle edit
  const handleEdit = async (maSinhVien: string) => {
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/sinh-vien/${encodeURIComponent(maSinhVien)}`)
      
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        toast.error(data?.message ?? "Không thể lấy thông tin sinh viên")
        return
      }

      const data = await response.json()
      const student = data.data as SinhVienDetail
      setEditingStudent(student)
      setFormData({
        hoTen: student.hoTen,
        gioiTinh: student.gioiTinh,
        maVaiTro: student.maVaiTro,
        tenDangNhap: student.tenDangNhap,
        matKhau: "",
        maSinhVien: student.maSinhVien,
        maNganh: student.maNganh,
        maDoiTuong: student.maDoiTuong ?? "",
        maXaPhuongQueQuan: student.maXaPhuongQueQuan,
      })
      setFormErrors({})
      setActiveView("them-moi")
    } catch {
      toast.error("Lỗi khi lấy thông tin sinh viên")
    }
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      hoTen: "",
      gioiTinh: 0,
      maVaiTro: "SINHVIEN",
      tenDangNhap: "",
      matKhau: "",
      maSinhVien: "",
      maNganh: "",
      maDoiTuong: "",
      maXaPhuongQueQuan: "",
    })
    setFormErrors({})
    setEditingStudent(null)
  }

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.hoTen.trim()) errors.hoTen = "Họ tên là bắt buộc"
    if (!formData.maSinhVien.trim()) errors.maSinhVien = "Mã sinh viên là bắt buộc"
    if (!formData.maNganh) errors.maNganh = "Ngành là bắt buộc"
    if (!formData.maXaPhuongQueQuan) errors.maXaPhuongQueQuan = "Xã/Phường quê quán là bắt buộc"

    // Only validate login credentials for new students
    if (!editingStudent) {
      if (!formData.tenDangNhap.trim()) errors.tenDangNhap = "Tên đăng nhập là bắt buộc"
      if (!formData.matKhau.trim()) errors.matKhau = "Mật khẩu là bắt buộc"
      if (formData.matKhau.length > 0 && formData.matKhau.length < 6) {
        errors.matKhau = "Mật khẩu phải có ít nhất 6 ký tự"
      }
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingStudent) {
        // Update existing student
        const response = await authenticatedFetch("/api/cap-nhat-sinh-vien", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            maSinhVien: formData.maSinhVien,
            hoTen: formData.hoTen,
            gioiTinh: formData.gioiTinh,
            maNganh: formData.maNganh,
            maDoiTuong: formData.maDoiTuong || null,
            maXaPhuongQueQuan: formData.maXaPhuongQueQuan,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật sinh viên thất bại")
          return
        }

        toast.success("Cập nhật sinh viên thành công!")
      } else {
        // Create new student
        const response = await authenticatedFetch("/api/lap-ho-so-sinh-vien", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hoTen: formData.hoTen,
            gioiTinh: formData.gioiTinh,
            maVaiTro: formData.maVaiTro,
            tenDangNhap: formData.tenDangNhap,
            matKhau: formData.matKhau,
            maSinhVien: formData.maSinhVien,
            maNganh: formData.maNganh,
            maDoiTuong: formData.maDoiTuong || null,
            maXaPhuongQueQuan: formData.maXaPhuongQueQuan,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm sinh viên thất bại")
          return
        }

        toast.success("Thêm sinh viên thành công!")
      }

      // Refresh list and go back
      resetForm()
      setActiveView("danh-sach")
      fetchStudents()
    } catch {
      toast.error("Lỗi khi lưu thông tin sinh viên")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Clear filters
  const clearFilters = () => {
    setFilterMaSinhVien("")
    setFilterHoTen("")
    setFilterMaNganh("")
    setFilterMaDoiTuong("")
  }

  const hasFilters = filterMaSinhVien || filterHoTen || filterMaNganh || filterMaDoiTuong
  const hasDoiTuongFilters = filterDoiTuongMaDoiTuong || filterDoiTuongTenDoiTuong

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  const DoiTuongSortIcon = ({ field }: { field: DoiTuongSortField }) => {
    if (doiTuongSortField !== field) return null
    return doiTuongSortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  // DoiTuong handlers
  const handleDoiTuongSort = (field: DoiTuongSortField) => {
    if (doiTuongSortField === field) {
      setDoiTuongSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setDoiTuongSortField(field)
      setDoiTuongSortOrder("asc")
    }
  }

  const resetDoiTuongForm = () => {
    setDoiTuongFormData({
      maDoiTuong: "",
      tenDoiTuong: "",
      tiLeGiamHocPhi: "",
    })
    setDoiTuongFormErrors({})
    setEditingDoiTuong(null)
  }

  const validateDoiTuongForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!doiTuongFormData.maDoiTuong.trim()) errors.maDoiTuong = "Mã đối tượng là bắt buộc"
    if (!doiTuongFormData.tenDoiTuong.trim()) errors.tenDoiTuong = "Tên đối tượng là bắt buộc"
    if (doiTuongFormData.tiLeGiamHocPhi === "" || typeof doiTuongFormData.tiLeGiamHocPhi !== "number") {
      errors.tiLeGiamHocPhi = "Tỷ lệ giảm học phí là bắt buộc"
    } else if (doiTuongFormData.tiLeGiamHocPhi < 0 || doiTuongFormData.tiLeGiamHocPhi > 100) {
      errors.tiLeGiamHocPhi = "Tỷ lệ giảm học phí phải nằm trong khoảng 0-100"
    }

    setDoiTuongFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleDoiTuongEdit = (doiTuong: DoiTuong) => {
    setEditingDoiTuong(doiTuong)
    setDoiTuongFormData({
      maDoiTuong: doiTuong.maDoiTuong,
      tenDoiTuong: doiTuong.tenDoiTuong,
      tiLeGiamHocPhi: doiTuong.tiLeGiamHocPhi,
    })
    setDoiTuongFormErrors({})
  }

  const handleDoiTuongSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateDoiTuongForm()) return

    setIsSubmittingDoiTuong(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingDoiTuong) {
        // Update existing DoiTuong
        const response = await authenticatedFetch(`/api/quan-ly-doi-tuong?maDoiTuong=${encodeURIComponent(doiTuongFormData.maDoiTuong)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenDoiTuong: doiTuongFormData.tenDoiTuong,
            tiLeGiamHocPhi: doiTuongFormData.tiLeGiamHocPhi,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật đối tượng thất bại")
          return
        }

        toast.success("Cập nhật đối tượng thành công!")
      } else {
        // Create new DoiTuong
        const response = await authenticatedFetch("/api/quan-ly-doi-tuong", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(doiTuongFormData),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm đối tượng thất bại")
          return
        }

        toast.success("Thêm đối tượng thành công!")
      }

      // Refresh list
      resetDoiTuongForm()
      fetchDoiTuongList()
      fetchFilterDropdowns() // Also refresh dropdown for student form
    } catch {
      toast.error("Lỗi khi lưu thông tin đối tượng")
    } finally {
      setIsSubmittingDoiTuong(false)
    }
  }

  const handleDoiTuongDelete = async (doiTuong: DoiTuong) => {
    setIsDeletingDoiTuong(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/quan-ly-doi-tuong?maDoiTuong=${encodeURIComponent(doiTuong.maDoiTuong)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa đối tượng thất bại")
        return
      }

      toast.success("Xóa đối tượng thành công!")
      setDeletingDoiTuong(null)
      fetchDoiTuongList()
      fetchFilterDropdowns() // Also refresh dropdown for student form
    } catch {
      toast.error("Lỗi khi xóa đối tượng")
    } finally {
      setIsDeletingDoiTuong(false)
    }
  }

  const clearDoiTuongFilters = () => {
    setFilterDoiTuongMaDoiTuong("")
    setFilterDoiTuongTenDoiTuong("")
  }

  // Filter and sort DoiTuong list
  const filteredAndSortedDoiTuongList = React.useMemo(() => {
    const filtered = doiTuongList.filter((dt) => {
      if (filterDoiTuongMaDoiTuong && !dt.maDoiTuong.toLowerCase().includes(filterDoiTuongMaDoiTuong.toLowerCase())) {
        return false
      }
      if (filterDoiTuongTenDoiTuong && !dt.tenDoiTuong.toLowerCase().includes(filterDoiTuongTenDoiTuong.toLowerCase())) {
        return false
      }
      return true
    })

    filtered.sort((a, b) => {
      let comparison = 0
      switch (doiTuongSortField) {
        case "maDoiTuong":
          comparison = a.maDoiTuong.localeCompare(b.maDoiTuong)
          break
        case "tenDoiTuong":
          comparison = a.tenDoiTuong.localeCompare(b.tenDoiTuong)
          break
        case "tiLeGiamHocPhi":
          comparison = a.tiLeGiamHocPhi - b.tiLeGiamHocPhi
          break
      }
      return doiTuongSortOrder === "asc" ? comparison : -comparison
    })

    return filtered
  }, [doiTuongList, filterDoiTuongMaDoiTuong, filterDoiTuongTenDoiTuong, doiTuongSortField, doiTuongSortOrder])

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Quản lý sinh viên
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem, thêm và chỉnh sửa thông tin sinh viên
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeView === "danh-sach" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "danh-sach" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("danh-sach")
                resetForm()
              }}
            >
              <Users className="size-4 mr-2" />
              Danh sách
            </Button>
            <Button 
              variant={activeView === "them-moi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "them-moi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("them-moi")
                resetForm()
              }}
            >
              <UserPlus className="size-4 mr-2" />
              {editingStudent ? "Chỉnh sửa" : "Thêm mới"}
            </Button>
            <Button 
              variant={activeView === "quan-ly-doi-tuong" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "quan-ly-doi-tuong" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("quan-ly-doi-tuong")
                resetDoiTuongForm()
              }}
            >
              <Tag className="size-4 mr-2" />
              Quản lý đối tượng
            </Button>
          </div>
        </div>

        {activeView === "danh-sach" ? (
          /* View 1: Student List */
          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <Users className="size-5 text-primary" />
                      Danh sách sinh viên
                    </CardTitle>
                    <CardDescription>
                      Tổng cộng {students.length} sinh viên
                    </CardDescription>
                  </div>
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="size-4 mr-1" />
                      Xóa bộ lọc
                    </Button>
                  )}
                </div>
                
                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Mã sinh viên..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterMaSinhVien}
                      onChange={(e) => setFilterMaSinhVien(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Họ tên..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterHoTen}
                      onChange={(e) => setFilterHoTen(e.target.value)}
                    />
                  </div>
                  <select
                    className="h-9 w-full rounded-md border border-primary/20 bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    value={filterMaNganh}
                    onChange={(e) => setFilterMaNganh(e.target.value)}
                  >
                    <option value="">Tất cả ngành</option>
                    {nganhList.map((n) => (
                      <option key={n.maNganh} value={n.maNganh}>{n.tenNganh}</option>
                    ))}
                  </select>
                  <select
                    className="h-9 w-full rounded-md border border-primary/20 bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    value={filterMaDoiTuong}
                    onChange={(e) => setFilterMaDoiTuong(e.target.value)}
                  >
                    <option value="">Tất cả đối tượng</option>
                    {doiTuongDropdownList.map((d) => (
                      <option key={d.maDoiTuong} value={d.maDoiTuong}>{d.tenDoiTuong}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="py-20 flex justify-center">
                  <Loader2 className="size-8 animate-spin text-primary/60" />
                </div>
              ) : error ? (
                <div className="py-20 text-center space-y-3">
                  <AlertCircle className="size-10 text-destructive mx-auto" />
                  <p className="text-destructive font-medium">{error}</p>
                  <Button variant="outline" size="sm" onClick={fetchStudents}>
                    Thử lại
                  </Button>
                </div>
              ) : students.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    {hasFilters ? "Không tìm thấy sinh viên nào phù hợp" : "Chưa có sinh viên nào trong hệ thống"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                      <tr>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("maSinhVien")}
                        >
                          <div className="flex items-center gap-1">
                            Mã SV
                            <SortIcon field="maSinhVien" />
                          </div>
                        </th>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("hoTen")}
                        >
                          <div className="flex items-center gap-1">
                            Họ tên
                            <SortIcon field="hoTen" />
                          </div>
                        </th>
                        <th className="px-6 py-4 font-bold">Giới tính</th>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("maNganh")}
                        >
                          <div className="flex items-center gap-1">
                            Ngành
                            <SortIcon field="maNganh" />
                          </div>
                        </th>
                        <th className="px-6 py-4 font-bold">Đối tượng</th>
                        <th className="px-6 py-4 font-bold">Quê quán</th>
                        <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {students.map((student) => (
                        <tr key={student.maSinhVien} className="bg-card hover:bg-accent/20 transition-colors group">
                          <td className="px-6 py-4 font-mono font-bold text-primary">{student.maSinhVien}</td>
                          <td className="px-6 py-4 font-medium text-foreground">{student.hoTen}</td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            <Badge variant="secondary" className="text-xs">
                              {getGioiTinhLabel(student.gioiTinh)}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            {student.nganh?.tenNganh ?? "—"}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            {student.doiTuong ? (
                              <Badge variant="outline" className="text-xs">
                                {student.doiTuong.tenDoiTuong}
                              </Badge>
                            ) : "—"}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground text-xs">
                            {student.xaPhuongQueQuan ? (
                              <>
                                {student.xaPhuongQueQuan.tenXaPhuong}
                                {student.xaPhuongQueQuan.tinhThanh && (
                                  <>, {student.xaPhuongQueQuan.tinhThanh.tenTinhThanh}</>
                                )}
                              </>
                            ) : "—"}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(student.maSinhVien)}
                              className="hover:bg-primary/10 hover:text-primary"
                            >
                              <Edit className="size-4 mr-1" />
                              Sửa
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        ) : activeView === "them-moi" ? (
          /* View 2: Add/Edit Student Form */
          <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <CardTitle className="text-xl flex items-center gap-2">
                {editingStudent ? <Edit className="size-5 text-primary" /> : <UserPlus className="size-5 text-primary" />}
                {editingStudent ? "Chỉnh sửa sinh viên" : "Thêm sinh viên mới"}
              </CardTitle>
              <CardDescription>
                {editingStudent 
                  ? `Đang chỉnh sửa sinh viên: ${editingStudent.maSinhVien} - ${editingStudent.hoTen}`
                  : "Điền thông tin để tạo hồ sơ sinh viên mới"
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingDropdowns ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="size-8 animate-spin text-primary/60" />
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="maSinhVien">Mã sinh viên <span className="text-destructive">*</span></Label>
                      <Input
                        id="maSinhVien"
                        value={formData.maSinhVien}
                        onChange={(e) => setFormData(prev => ({ ...prev, maSinhVien: e.target.value }))}
                        disabled={!!editingStudent}
                        aria-invalid={Boolean(formErrors.maSinhVien)}
                        className="border-primary/30"
                        placeholder="VD: SV001"
                      />
                      {formErrors.maSinhVien && (
                        <p className="text-xs text-destructive">{formErrors.maSinhVien}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="hoTen">Họ tên <span className="text-destructive">*</span></Label>
                      <Input
                        id="hoTen"
                        value={formData.hoTen}
                        onChange={(e) => setFormData(prev => ({ ...prev, hoTen: e.target.value }))}
                        aria-invalid={Boolean(formErrors.hoTen)}
                        className="border-primary/30"
                        placeholder="VD: Nguyễn Văn A"
                      />
                      {formErrors.hoTen && (
                        <p className="text-xs text-destructive">{formErrors.hoTen}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="gioiTinh">Giới tính <span className="text-destructive">*</span></Label>
                      <select
                        id="gioiTinh"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        value={formData.gioiTinh}
                        onChange={(e) => setFormData(prev => ({ ...prev, gioiTinh: parseInt(e.target.value) }))}
                      >
                        {GIOI_TINH_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="maNganh">Ngành <span className="text-destructive">*</span></Label>
                      <select
                        id="maNganh"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive"
                        aria-invalid={Boolean(formErrors.maNganh)}
                        value={formData.maNganh}
                        onChange={(e) => setFormData(prev => ({ ...prev, maNganh: e.target.value }))}
                      >
                        <option value="">-- Chọn ngành --</option>
                        {nganhList.map((n) => (
                          <option key={n.maNganh} value={n.maNganh}>
                            {n.tenNganh} {n.khoa ? `(${n.khoa.tenKhoa})` : ""}
                          </option>
                        ))}
                      </select>
                      {formErrors.maNganh && (
                        <p className="text-xs text-destructive">{formErrors.maNganh}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="maDoiTuong">Đối tượng (tùy chọn)</Label>
                      <select
                        id="maDoiTuong"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        value={formData.maDoiTuong}
                        onChange={(e) => setFormData(prev => ({ ...prev, maDoiTuong: e.target.value }))}
                      >
                        <option value="">-- Không có --</option>
                        {doiTuongDropdownList.map((d) => (
                          <option key={d.maDoiTuong} value={d.maDoiTuong}>
                            {d.tenDoiTuong} (Giảm {d.tiLeGiamHocPhi}%)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="xaPhuongSearch">Xã/Phường quê quán <span className="text-destructive">*</span></Label>
                      <Input
                        id="xaPhuongSearch"
                        value={xaPhuongSearch}
                        onChange={(e) => setXaPhuongSearch(e.target.value)}
                        placeholder="Tìm xã/phường..."
                        className="mb-2"
                      />
                      <select
                        id="maXaPhuongQueQuan"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive"
                        aria-invalid={Boolean(formErrors.maXaPhuongQueQuan)}
                        value={formData.maXaPhuongQueQuan}
                        onChange={(e) => setFormData(prev => ({ ...prev, maXaPhuongQueQuan: e.target.value }))}
                      >
                        <option value="">-- Chọn xã/phường --</option>
                        {xaPhuongList.map((x) => (
                          <option key={x.maXaPhuong} value={x.maXaPhuong}>
                            {x.tenXaPhuong} {x.tinhThanh ? `(${x.tinhThanh.tenTinhThanh})` : ""}
                          </option>
                        ))}
                      </select>
                      {formErrors.maXaPhuongQueQuan && (
                        <p className="text-xs text-destructive">{formErrors.maXaPhuongQueQuan}</p>
                      )}
                    </div>
                  </div>

                  {/* Login credentials - only for new students */}
                  {!editingStudent && (
                    <>
                      <div className="border-t pt-6">
                        <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wide">
                          Thông tin đăng nhập
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="tenDangNhap">Tên đăng nhập <span className="text-destructive">*</span></Label>
                            <Input
                              id="tenDangNhap"
                              value={formData.tenDangNhap}
                              onChange={(e) => setFormData(prev => ({ ...prev, tenDangNhap: e.target.value }))}
                              aria-invalid={Boolean(formErrors.tenDangNhap)}
                              className="border-primary/30"
                              placeholder="VD: sinhvien001"
                            />
                            {formErrors.tenDangNhap && (
                              <p className="text-xs text-destructive">{formErrors.tenDangNhap}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="matKhau">Mật khẩu <span className="text-destructive">*</span></Label>
                            <Input
                              id="matKhau"
                              type="password"
                              value={formData.matKhau}
                              onChange={(e) => setFormData(prev => ({ ...prev, matKhau: e.target.value }))}
                              aria-invalid={Boolean(formErrors.matKhau)}
                              className="border-primary/30"
                              placeholder="Tối thiểu 6 ký tự"
                            />
                            {formErrors.matKhau && (
                              <p className="text-xs text-destructive">{formErrors.matKhau}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetForm()
                        setActiveView("danh-sach")
                      }}
                      disabled={isSubmitting}
                    >
                      <X className="size-4 mr-1" />
                      Hủy
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang lưu...
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-1" />
                          {editingStudent ? "Cập nhật" : "Thêm sinh viên"}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        ) : activeView === "quan-ly-doi-tuong" ? (
          /* View 3: DoiTuong Management */
          editingDoiTuong === null ? (
            /* DoiTuong List View */
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <Tag className="size-5 text-primary" />
                        Quản lý đối tượng
                      </CardTitle>
                      <CardDescription>
                        Tổng cộng {doiTuongList.length} đối tượng
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      {hasDoiTuongFilters && (
                        <Button variant="ghost" size="sm" onClick={clearDoiTuongFilters}>
                          <X className="size-4 mr-1" />
                          Xóa bộ lọc
                        </Button>
                      )}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          resetDoiTuongForm()
                          setEditingDoiTuong({ maDoiTuong: "", tenDoiTuong: "", tiLeGiamHocPhi: 0 })
                        }}
                      >
                        <Tag className="size-4 mr-1" />
                        Thêm mới
                      </Button>
                    </div>
                  </div>
                  
                  {/* Filters */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Mã đối tượng..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterDoiTuongMaDoiTuong}
                        onChange={(e) => setFilterDoiTuongMaDoiTuong(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Tên đối tượng..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterDoiTuongTenDoiTuong}
                        onChange={(e) => setFilterDoiTuongTenDoiTuong(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingDoiTuong ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : doiTuongError ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{doiTuongError}</p>
                    <Button variant="outline" size="sm" onClick={fetchDoiTuongList}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredAndSortedDoiTuongList.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">
                      {hasDoiTuongFilters ? "Không tìm thấy đối tượng nào phù hợp" : "Chưa có đối tượng nào trong hệ thống"}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                        <tr>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleDoiTuongSort("maDoiTuong")}
                          >
                            <div className="flex items-center gap-1">
                              Mã đối tượng
                              <DoiTuongSortIcon field="maDoiTuong" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleDoiTuongSort("tenDoiTuong")}
                          >
                            <div className="flex items-center gap-1">
                              Tên đối tượng
                              <DoiTuongSortIcon field="tenDoiTuong" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleDoiTuongSort("tiLeGiamHocPhi")}
                          >
                            <div className="flex items-center gap-1">
                              Tỷ lệ giảm học phí (%)
                              <DoiTuongSortIcon field="tiLeGiamHocPhi" />
                            </div>
                          </th>
                          <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredAndSortedDoiTuongList.map((doiTuong) => (
                          <tr key={doiTuong.maDoiTuong} className="bg-card hover:bg-accent/20 transition-colors group">
                            <td className="px-6 py-4 font-mono font-bold text-primary">{doiTuong.maDoiTuong}</td>
                            <td className="px-6 py-4 font-medium text-foreground">{doiTuong.tenDoiTuong}</td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              <Badge variant="secondary" className="text-xs">
                                {doiTuong.tiLeGiamHocPhi}%
                              </Badge>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <div className="flex justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDoiTuongEdit(doiTuong)}
                                  className="hover:bg-primary/10 hover:text-primary"
                                >
                                  <Edit className="size-4 mr-1" />
                                  Sửa
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeletingDoiTuong(doiTuong)}
                                  className="hover:bg-destructive/10 hover:text-destructive"
                                  disabled={isDeletingDoiTuong}
                                >
                                  <Trash2 className="size-4 mr-1" />
                                  Xóa
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            /* DoiTuong Add/Edit Form */
            <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  {editingDoiTuong && editingDoiTuong.maDoiTuong && editingDoiTuong.maDoiTuong !== "" ? <Edit className="size-5 text-primary" /> : <Tag className="size-5 text-primary" />}
                  {editingDoiTuong && editingDoiTuong.maDoiTuong && editingDoiTuong.maDoiTuong !== "" ? "Chỉnh sửa đối tượng" : "Thêm đối tượng mới"}
                </CardTitle>
                <CardDescription>
                  {editingDoiTuong && editingDoiTuong.maDoiTuong && editingDoiTuong.maDoiTuong !== ""
                    ? `Đang chỉnh sửa đối tượng: ${editingDoiTuong.maDoiTuong} - ${editingDoiTuong.tenDoiTuong}`
                    : "Điền thông tin để tạo đối tượng mới"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleDoiTuongSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="doiTuongMaDoiTuong">Mã đối tượng <span className="text-destructive">*</span></Label>
                      <Input
                        id="doiTuongMaDoiTuong"
                        value={doiTuongFormData.maDoiTuong}
                        onChange={(e) => setDoiTuongFormData(prev => ({ ...prev, maDoiTuong: e.target.value }))}
                        disabled={!!(editingDoiTuong && editingDoiTuong.maDoiTuong && editingDoiTuong.maDoiTuong !== "")}
                        aria-invalid={Boolean(doiTuongFormErrors.maDoiTuong)}
                        className="border-primary/30"
                        placeholder="VD: DT001"
                      />
                      {doiTuongFormErrors.maDoiTuong && (
                        <p className="text-xs text-destructive">{doiTuongFormErrors.maDoiTuong}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="doiTuongTenDoiTuong">Tên đối tượng <span className="text-destructive">*</span></Label>
                      <Input
                        id="doiTuongTenDoiTuong"
                        value={doiTuongFormData.tenDoiTuong}
                        onChange={(e) => setDoiTuongFormData(prev => ({ ...prev, tenDoiTuong: e.target.value }))}
                        aria-invalid={Boolean(doiTuongFormErrors.tenDoiTuong)}
                        className="border-primary/30"
                        placeholder="VD: Con thương binh"
                      />
                      {doiTuongFormErrors.tenDoiTuong && (
                        <p className="text-xs text-destructive">{doiTuongFormErrors.tenDoiTuong}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="doiTuongTiLeGiamHocPhi">Tỷ lệ giảm học phí (%) <span className="text-destructive">*</span></Label>
                    <Input
                      id="doiTuongTiLeGiamHocPhi"
                      type="number"
                      min="0"
                      max="100"
                      value={doiTuongFormData.tiLeGiamHocPhi}
                      onChange={(e) => setDoiTuongFormData(prev => ({ 
                        ...prev, 
                        tiLeGiamHocPhi: e.target.value === "" ? "" : parseInt(e.target.value) || ""
                      }))}
                      aria-invalid={Boolean(doiTuongFormErrors.tiLeGiamHocPhi)}
                      className="border-primary/30"
                      placeholder="VD: 50"
                    />
                    {doiTuongFormErrors.tiLeGiamHocPhi && (
                      <p className="text-xs text-destructive">{doiTuongFormErrors.tiLeGiamHocPhi}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Nhập số từ 0 đến 100</p>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetDoiTuongForm()
                      }}
                      disabled={isSubmittingDoiTuong}
                    >
                      <X className="size-4 mr-1" />
                      Hủy
                    </Button>
                    <Button type="submit" disabled={isSubmittingDoiTuong}>
                      {isSubmittingDoiTuong ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang lưu...
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-1" />
                          {editingDoiTuong && editingDoiTuong.maDoiTuong && editingDoiTuong.maDoiTuong !== "" ? "Cập nhật" : "Thêm đối tượng"}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )
        ) : null}

        {/* Delete Confirmation Dialog */}
        {deletingDoiTuong && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="max-w-md w-full mx-4">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa đối tượng &quot;{deletingDoiTuong.tenDoiTuong}&quot; (Mã: {deletingDoiTuong.maDoiTuong})?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Hành động này không thể hoàn tác. Nếu đối tượng đang được sử dụng bởi sinh viên, bạn sẽ không thể xóa.
                </p>
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setDeletingDoiTuong(null)}
                    disabled={isDeletingDoiTuong}
                  >
                    Hủy
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleDoiTuongDelete(deletingDoiTuong)}
                    disabled={isDeletingDoiTuong}
                  >
                    {isDeletingDoiTuong ? (
                      <>
                        <Loader2 className="size-4 mr-1 animate-spin" />
                        Đang xóa...
                      </>
                    ) : (
                      <>
                        <Trash2 className="size-4 mr-1" />
                        Xóa
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

