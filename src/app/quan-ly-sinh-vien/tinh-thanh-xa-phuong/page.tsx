"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  Loader2, 
  AlertCircle,
  Edit,
  ChevronUp,
  ChevronDown,
  X,
  Save,
  Trash2,
  MapPin,
  Building2,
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
type TinhThanh = {
  maTinhThanh: string
  tenTinhThanh: string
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

type TabType = "tinh-thanh" | "xa-phuong"
type SortOrder = "asc" | "desc"
type TinhThanhSortField = "maTinhThanh" | "tenTinhThanh"
type XaPhuongSortField = "maXaPhuong" | "tenXaPhuong" | "tinhThanh"

// Form state types
type TinhThanhFormData = {
  maTinhThanh: string
  tenTinhThanh: string
}

type XaPhuongFormData = {
  maXaPhuong: string
  tenXaPhuong: string
  maTinhThanh: string
  vungSauVungXa: boolean
}

export default function TinhThanhXaPhuongPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Tab state
  const [activeTab, setActiveTab] = React.useState<TabType>("tinh-thanh")

  // TinhThanh state
  const [tinhThanhList, setTinhThanhList] = React.useState<TinhThanh[]>([])
  const [isLoadingTinhThanh, setIsLoadingTinhThanh] = React.useState(true)
  const [tinhThanhError, setTinhThanhError] = React.useState<string | null>(null)
  const [editingTinhThanh, setEditingTinhThanh] = React.useState<TinhThanh | null>(null)
  const [tinhThanhFormData, setTinhThanhFormData] = React.useState<TinhThanhFormData>({
    maTinhThanh: "",
    tenTinhThanh: "",
  })
  const [isSubmittingTinhThanh, setIsSubmittingTinhThanh] = React.useState(false)
  const [tinhThanhFormErrors, setTinhThanhFormErrors] = React.useState<Record<string, string>>({})
  const [deletingTinhThanh, setDeletingTinhThanh] = React.useState<TinhThanh | null>(null)
  const [isDeletingTinhThanh, setIsDeletingTinhThanh] = React.useState(false)
  const [filterTinhThanhMaTinhThanh, setFilterTinhThanhMaTinhThanh] = React.useState("")
  const [filterTinhThanhTenTinhThanh, setFilterTinhThanhTenTinhThanh] = React.useState("")
  const [tinhThanhSortField, setTinhThanhSortField] = React.useState<TinhThanhSortField>("maTinhThanh")
  const [tinhThanhSortOrder, setTinhThanhSortOrder] = React.useState<SortOrder>("asc")

  // XaPhuong state
  const [xaPhuongList, setXaPhuongList] = React.useState<XaPhuong[]>([])
  const [isLoadingXaPhuong, setIsLoadingXaPhuong] = React.useState(true)
  const [xaPhuongError, setXaPhuongError] = React.useState<string | null>(null)
  const [editingXaPhuong, setEditingXaPhuong] = React.useState<XaPhuong | null>(null)
  const [xaPhuongFormData, setXaPhuongFormData] = React.useState<XaPhuongFormData>({
    maXaPhuong: "",
    tenXaPhuong: "",
    maTinhThanh: "",
    vungSauVungXa: false,
  })
  const [isSubmittingXaPhuong, setIsSubmittingXaPhuong] = React.useState(false)
  const [xaPhuongFormErrors, setXaPhuongFormErrors] = React.useState<Record<string, string>>({})
  const [deletingXaPhuong, setDeletingXaPhuong] = React.useState<XaPhuong | null>(null)
  const [isDeletingXaPhuong, setIsDeletingXaPhuong] = React.useState(false)
  const [filterXaPhuongMaXaPhuong, setFilterXaPhuongMaXaPhuong] = React.useState("")
  const [filterXaPhuongTenXaPhuong, setFilterXaPhuongTenXaPhuong] = React.useState("")
  const [filterXaPhuongMaTinhThanh, setFilterXaPhuongMaTinhThanh] = React.useState("")
  const [xaPhuongSortField, setXaPhuongSortField] = React.useState<XaPhuongSortField>("maXaPhuong")
  const [xaPhuongSortOrder, setXaPhuongSortOrder] = React.useState<SortOrder>("asc")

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

  // Fetch TinhThanh list
  const fetchTinhThanhList = React.useCallback(async () => {
    setIsLoadingTinhThanh(true)
    setTinhThanhError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/quan-ly-tinh-thanh")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setTinhThanhError(data?.message ?? "Không thể tải danh sách tỉnh thành")
        return
      }

      const data = await response.json()
      setTinhThanhList(data.data ?? [])
    } catch {
      setTinhThanhError("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingTinhThanh(false)
    }
  }, [])

  // Fetch XaPhuong list
  const fetchXaPhuongList = React.useCallback(async () => {
    setIsLoadingXaPhuong(true)
    setXaPhuongError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const params = new URLSearchParams()
      if (filterXaPhuongMaTinhThanh) params.set("maTinhThanh", filterXaPhuongMaTinhThanh)
      if (filterXaPhuongTenXaPhuong) params.set("search", filterXaPhuongTenXaPhuong)

      const url = `/api/quan-ly-xa-phuong${params.toString() ? `?${params.toString()}` : ""}`
      const response = await authenticatedFetch(url)

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setXaPhuongError(data?.message ?? "Không thể tải danh sách xã/phường")
        return
      }

      const data = await response.json()
      setXaPhuongList(data.data ?? [])
    } catch {
      setXaPhuongError("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingXaPhuong(false)
    }
  }, [filterXaPhuongMaTinhThanh, filterXaPhuongTenXaPhuong])

  // Fetch TinhThanh when authenticated (needed for both tabs)
  React.useEffect(() => {
    if (isAuthenticated && tinhThanhList.length === 0) {
      fetchTinhThanhList()
    }
  }, [isAuthenticated, tinhThanhList.length, fetchTinhThanhList])

  // Fetch data based on active tab
  React.useEffect(() => {
    if (isAuthenticated) {
      if (activeTab === "tinh-thanh") {
        fetchTinhThanhList()
      } else {
        fetchXaPhuongList()
      }
    }
  }, [isAuthenticated, activeTab, fetchTinhThanhList, fetchXaPhuongList])

  // TinhThanh handlers
  const handleTinhThanhSort = (field: TinhThanhSortField) => {
    if (tinhThanhSortField === field) {
      setTinhThanhSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setTinhThanhSortField(field)
      setTinhThanhSortOrder("asc")
    }
  }

  const resetTinhThanhForm = () => {
    setTinhThanhFormData({
      maTinhThanh: "",
      tenTinhThanh: "",
    })
    setTinhThanhFormErrors({})
    setEditingTinhThanh(null)
  }

  const validateTinhThanhForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!tinhThanhFormData.maTinhThanh.trim()) errors.maTinhThanh = "Mã tỉnh thành là bắt buộc"
    if (!tinhThanhFormData.tenTinhThanh.trim()) errors.tenTinhThanh = "Tên tỉnh thành là bắt buộc"

    setTinhThanhFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleTinhThanhEdit = (tinhThanh: TinhThanh) => {
    setEditingTinhThanh(tinhThanh)
    setTinhThanhFormData({
      maTinhThanh: tinhThanh.maTinhThanh,
      tenTinhThanh: tinhThanh.tenTinhThanh,
    })
    setTinhThanhFormErrors({})
  }

  const handleTinhThanhSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateTinhThanhForm()) return

    setIsSubmittingTinhThanh(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingTinhThanh) {
        // Update existing TinhThanh
        const response = await authenticatedFetch(`/api/quan-ly-tinh-thanh?maTinhThanh=${encodeURIComponent(tinhThanhFormData.maTinhThanh)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenTinhThanh: tinhThanhFormData.tenTinhThanh,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật tỉnh thành thất bại")
          return
        }

        toast.success("Cập nhật tỉnh thành thành công!")
      } else {
        // Create new TinhThanh
        const response = await authenticatedFetch("/api/quan-ly-tinh-thanh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tinhThanhFormData),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm tỉnh thành thất bại")
          return
        }

        toast.success("Thêm tỉnh thành thành công!")
      }

      // Refresh list
      resetTinhThanhForm()
      fetchTinhThanhList()
    } catch {
      toast.error("Lỗi khi lưu thông tin tỉnh thành")
    } finally {
      setIsSubmittingTinhThanh(false)
    }
  }

  const handleTinhThanhDelete = async (tinhThanh: TinhThanh) => {
    setIsDeletingTinhThanh(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/quan-ly-tinh-thanh?maTinhThanh=${encodeURIComponent(tinhThanh.maTinhThanh)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa tỉnh thành thất bại")
        return
      }

      toast.success("Xóa tỉnh thành thành công!")
      setDeletingTinhThanh(null)
      fetchTinhThanhList()
    } catch {
      toast.error("Lỗi khi xóa tỉnh thành")
    } finally {
      setIsDeletingTinhThanh(false)
    }
  }

  const clearTinhThanhFilters = () => {
    setFilterTinhThanhMaTinhThanh("")
    setFilterTinhThanhTenTinhThanh("")
  }

  // XaPhuong handlers
  const handleXaPhuongSort = (field: XaPhuongSortField) => {
    if (xaPhuongSortField === field) {
      setXaPhuongSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setXaPhuongSortField(field)
      setXaPhuongSortOrder("asc")
    }
  }

  const resetXaPhuongForm = () => {
    setXaPhuongFormData({
      maXaPhuong: "",
      tenXaPhuong: "",
      maTinhThanh: "",
      vungSauVungXa: false,
    })
    setXaPhuongFormErrors({})
    setEditingXaPhuong(null)
  }

  const validateXaPhuongForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!xaPhuongFormData.maXaPhuong.trim()) errors.maXaPhuong = "Mã xã/phường là bắt buộc"
    if (!xaPhuongFormData.tenXaPhuong.trim()) errors.tenXaPhuong = "Tên xã/phường là bắt buộc"
    if (!xaPhuongFormData.maTinhThanh) errors.maTinhThanh = "Tỉnh thành là bắt buộc"

    setXaPhuongFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleXaPhuongEdit = (xaPhuong: XaPhuong) => {
    setEditingXaPhuong(xaPhuong)
    setXaPhuongFormData({
      maXaPhuong: xaPhuong.maXaPhuong,
      tenXaPhuong: xaPhuong.tenXaPhuong,
      maTinhThanh: xaPhuong.tinhThanh?.maTinhThanh ?? "",
      vungSauVungXa: xaPhuong.vungSauVungXa,
    })
    setXaPhuongFormErrors({})
  }

  const handleXaPhuongSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateXaPhuongForm()) return

    setIsSubmittingXaPhuong(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingXaPhuong) {
        // Update existing XaPhuong
        const response = await authenticatedFetch(`/api/quan-ly-xa-phuong?maXaPhuong=${encodeURIComponent(xaPhuongFormData.maXaPhuong)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenXaPhuong: xaPhuongFormData.tenXaPhuong,
            maTinhThanh: xaPhuongFormData.maTinhThanh,
            vungSauVungXa: xaPhuongFormData.vungSauVungXa,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật xã/phường thất bại")
          return
        }

        toast.success("Cập nhật xã/phường thành công!")
      } else {
        // Create new XaPhuong
        const response = await authenticatedFetch("/api/quan-ly-xa-phuong", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(xaPhuongFormData),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm xã/phường thất bại")
          return
        }

        toast.success("Thêm xã/phường thành công!")
      }

      // Refresh list
      resetXaPhuongForm()
      fetchXaPhuongList()
    } catch {
      toast.error("Lỗi khi lưu thông tin xã/phường")
    } finally {
      setIsSubmittingXaPhuong(false)
    }
  }

  const handleXaPhuongDelete = async (xaPhuong: XaPhuong) => {
    setIsDeletingXaPhuong(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/quan-ly-xa-phuong?maXaPhuong=${encodeURIComponent(xaPhuong.maXaPhuong)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa xã/phường thất bại")
        return
      }

      toast.success("Xóa xã/phường thành công!")
      setDeletingXaPhuong(null)
      fetchXaPhuongList()
    } catch {
      toast.error("Lỗi khi xóa xã/phường")
    } finally {
      setIsDeletingXaPhuong(false)
    }
  }

  const clearXaPhuongFilters = () => {
    setFilterXaPhuongMaXaPhuong("")
    setFilterXaPhuongTenXaPhuong("")
    setFilterXaPhuongMaTinhThanh("")
  }

  // Filter and sort TinhThanh list
  const filteredAndSortedTinhThanhList = React.useMemo(() => {
    const filtered = tinhThanhList.filter((tt) => {
      if (filterTinhThanhMaTinhThanh && !tt.maTinhThanh.toLowerCase().includes(filterTinhThanhMaTinhThanh.toLowerCase())) {
        return false
      }
      if (filterTinhThanhTenTinhThanh && !tt.tenTinhThanh.toLowerCase().includes(filterTinhThanhTenTinhThanh.toLowerCase())) {
        return false
      }
      return true
    })

    filtered.sort((a, b) => {
      let comparison = 0
      switch (tinhThanhSortField) {
        case "maTinhThanh":
          comparison = a.maTinhThanh.localeCompare(b.maTinhThanh)
          break
        case "tenTinhThanh":
          comparison = a.tenTinhThanh.localeCompare(b.tenTinhThanh)
          break
      }
      return tinhThanhSortOrder === "asc" ? comparison : -comparison
    })

    return filtered
  }, [tinhThanhList, filterTinhThanhMaTinhThanh, filterTinhThanhTenTinhThanh, tinhThanhSortField, tinhThanhSortOrder])

  // Filter and sort XaPhuong list
  const filteredAndSortedXaPhuongList = React.useMemo(() => {
    let filtered = [...xaPhuongList]

    // Apply filters
    if (filterXaPhuongMaXaPhuong) {
      filtered = filtered.filter(xp => 
        xp.maXaPhuong.toLowerCase().includes(filterXaPhuongMaXaPhuong.toLowerCase())
      )
    }
    if (filterXaPhuongTenXaPhuong) {
      filtered = filtered.filter(xp => 
        xp.tenXaPhuong.toLowerCase().includes(filterXaPhuongTenXaPhuong.toLowerCase())
      )
    }
    if (filterXaPhuongMaTinhThanh) {
      filtered = filtered.filter(xp => 
        xp.tinhThanh?.maTinhThanh === filterXaPhuongMaTinhThanh
      )
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0
      switch (xaPhuongSortField) {
        case "maXaPhuong":
          comparison = a.maXaPhuong.localeCompare(b.maXaPhuong)
          break
        case "tenXaPhuong":
          comparison = a.tenXaPhuong.localeCompare(b.tenXaPhuong)
          break
        case "tinhThanh":
          comparison = (a.tinhThanh?.tenTinhThanh ?? "").localeCompare(b.tinhThanh?.tenTinhThanh ?? "")
          break
      }
      return xaPhuongSortOrder === "asc" ? comparison : -comparison
    })

    return filtered
  }, [xaPhuongList, filterXaPhuongMaXaPhuong, filterXaPhuongTenXaPhuong, filterXaPhuongMaTinhThanh, xaPhuongSortField, xaPhuongSortOrder])

  const hasTinhThanhFilters = filterTinhThanhMaTinhThanh || filterTinhThanhTenTinhThanh
  const hasXaPhuongFilters = filterXaPhuongMaXaPhuong || filterXaPhuongTenXaPhuong || filterXaPhuongMaTinhThanh

  const TinhThanhSortIcon = ({ field }: { field: TinhThanhSortField }) => {
    if (tinhThanhSortField !== field) return null
    return tinhThanhSortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  const XaPhuongSortIcon = ({ field }: { field: XaPhuongSortField }) => {
    if (xaPhuongSortField !== field) return null
    return xaPhuongSortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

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
              Quản lý tỉnh thành và xã phường
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem, thêm, chỉnh sửa và xóa thông tin tỉnh thành và xã/phường
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeTab === "tinh-thanh" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeTab === "tinh-thanh" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveTab("tinh-thanh")
                resetTinhThanhForm()
                resetXaPhuongForm()
              }}
            >
              <Building2 className="size-4 mr-2" />
              Tỉnh thành
            </Button>
            <Button 
              variant={activeTab === "xa-phuong" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeTab === "xa-phuong" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveTab("xa-phuong")
                resetTinhThanhForm()
                resetXaPhuongForm()
              }}
            >
              <MapPin className="size-4 mr-2" />
              Xã phường
            </Button>
          </div>
        </div>

        {activeTab === "tinh-thanh" ? (
          /* TinhThanh Management */
          editingTinhThanh === null ? (
            /* TinhThanh List View */
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <Building2 className="size-5 text-primary" />
                        Quản lý tỉnh thành
                      </CardTitle>
                      <CardDescription>
                        Tổng cộng {tinhThanhList.length} tỉnh thành
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      {hasTinhThanhFilters && (
                        <Button variant="ghost" size="sm" onClick={clearTinhThanhFilters}>
                          <X className="size-4 mr-1" />
                          Xóa bộ lọc
                        </Button>
                      )}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          resetTinhThanhForm()
                          setEditingTinhThanh({ maTinhThanh: "", tenTinhThanh: "" })
                        }}
                      >
                        <Building2 className="size-4 mr-1" />
                        Thêm mới
                      </Button>
                    </div>
                  </div>
                  
                  {/* Filters */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Mã tỉnh thành..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterTinhThanhMaTinhThanh}
                        onChange={(e) => setFilterTinhThanhMaTinhThanh(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Tên tỉnh thành..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterTinhThanhTenTinhThanh}
                        onChange={(e) => setFilterTinhThanhTenTinhThanh(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingTinhThanh ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : tinhThanhError ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{tinhThanhError}</p>
                    <Button variant="outline" size="sm" onClick={fetchTinhThanhList}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredAndSortedTinhThanhList.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">
                      {hasTinhThanhFilters ? "Không tìm thấy tỉnh thành nào phù hợp" : "Chưa có tỉnh thành nào trong hệ thống"}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                        <tr>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleTinhThanhSort("maTinhThanh")}
                          >
                            <div className="flex items-center gap-1">
                              Mã tỉnh thành
                              <TinhThanhSortIcon field="maTinhThanh" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleTinhThanhSort("tenTinhThanh")}
                          >
                            <div className="flex items-center gap-1">
                              Tên tỉnh thành
                              <TinhThanhSortIcon field="tenTinhThanh" />
                            </div>
                          </th>
                          <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredAndSortedTinhThanhList.map((tinhThanh) => (
                          <tr key={tinhThanh.maTinhThanh} className="bg-card hover:bg-accent/20 transition-colors group">
                            <td className="px-6 py-4 font-mono font-bold text-primary">{tinhThanh.maTinhThanh}</td>
                            <td className="px-6 py-4 font-medium text-foreground">{tinhThanh.tenTinhThanh}</td>
                            <td className="px-6 py-4 text-center">
                              <div className="flex justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleTinhThanhEdit(tinhThanh)}
                                  className="hover:bg-primary/10 hover:text-primary"
                                >
                                  <Edit className="size-4 mr-1" />
                                  Sửa
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeletingTinhThanh(tinhThanh)}
                                  className="hover:bg-destructive/10 hover:text-destructive"
                                  disabled={isDeletingTinhThanh}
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
            /* TinhThanh Add/Edit Form */
            <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  {editingTinhThanh && editingTinhThanh.maTinhThanh && editingTinhThanh.maTinhThanh !== "" ? <Edit className="size-5 text-primary" /> : <Building2 className="size-5 text-primary" />}
                  {editingTinhThanh && editingTinhThanh.maTinhThanh && editingTinhThanh.maTinhThanh !== "" ? "Chỉnh sửa tỉnh thành" : "Thêm tỉnh thành mới"}
                </CardTitle>
                <CardDescription>
                  {editingTinhThanh && editingTinhThanh.maTinhThanh && editingTinhThanh.maTinhThanh !== ""
                    ? `Đang chỉnh sửa tỉnh thành: ${editingTinhThanh.maTinhThanh} - ${editingTinhThanh.tenTinhThanh}`
                    : "Điền thông tin để tạo tỉnh thành mới"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleTinhThanhSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="tinhThanhMaTinhThanh">Mã tỉnh thành <span className="text-destructive">*</span></Label>
                      <Input
                        id="tinhThanhMaTinhThanh"
                        value={tinhThanhFormData.maTinhThanh}
                        onChange={(e) => setTinhThanhFormData(prev => ({ ...prev, maTinhThanh: e.target.value }))}
                        disabled={!!(editingTinhThanh && editingTinhThanh.maTinhThanh && editingTinhThanh.maTinhThanh !== "")}
                        aria-invalid={Boolean(tinhThanhFormErrors.maTinhThanh)}
                        className="border-primary/30"
                        placeholder="VD: TT001"
                      />
                      {tinhThanhFormErrors.maTinhThanh && (
                        <p className="text-xs text-destructive">{tinhThanhFormErrors.maTinhThanh}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tinhThanhTenTinhThanh">Tên tỉnh thành <span className="text-destructive">*</span></Label>
                      <Input
                        id="tinhThanhTenTinhThanh"
                        value={tinhThanhFormData.tenTinhThanh}
                        onChange={(e) => setTinhThanhFormData(prev => ({ ...prev, tenTinhThanh: e.target.value }))}
                        aria-invalid={Boolean(tinhThanhFormErrors.tenTinhThanh)}
                        className="border-primary/30"
                        placeholder="VD: Thành phố Hồ Chí Minh"
                      />
                      {tinhThanhFormErrors.tenTinhThanh && (
                        <p className="text-xs text-destructive">{tinhThanhFormErrors.tenTinhThanh}</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetTinhThanhForm()
                      }}
                      disabled={isSubmittingTinhThanh}
                    >
                      <X className="size-4 mr-1" />
                      Hủy
                    </Button>
                    <Button type="submit" disabled={isSubmittingTinhThanh}>
                      {isSubmittingTinhThanh ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang lưu...
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-1" />
                          {editingTinhThanh && editingTinhThanh.maTinhThanh && editingTinhThanh.maTinhThanh !== "" ? "Cập nhật" : "Thêm tỉnh thành"}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )
        ) : (
          /* XaPhuong Management */
          editingXaPhuong === null ? (
            /* XaPhuong List View */
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <MapPin className="size-5 text-primary" />
                        Quản lý xã/phường
                      </CardTitle>
                      <CardDescription>
                        Tổng cộng {xaPhuongList.length} xã/phường
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      {hasXaPhuongFilters && (
                        <Button variant="ghost" size="sm" onClick={clearXaPhuongFilters}>
                          <X className="size-4 mr-1" />
                          Xóa bộ lọc
                        </Button>
                      )}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          resetXaPhuongForm()
                          setEditingXaPhuong({ 
                            maXaPhuong: "", 
                            tenXaPhuong: "", 
                            vungSauVungXa: false,
                            tinhThanh: null
                          })
                        }}
                      >
                        <MapPin className="size-4 mr-1" />
                        Thêm mới
                      </Button>
                    </div>
                  </div>
                  
                  {/* Filters */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Mã xã/phường..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterXaPhuongMaXaPhuong}
                        onChange={(e) => setFilterXaPhuongMaXaPhuong(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Tên xã/phường..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterXaPhuongTenXaPhuong}
                        onChange={(e) => setFilterXaPhuongTenXaPhuong(e.target.value)}
                      />
                    </div>
                    <select
                      className="h-9 w-full rounded-md border border-primary/20 bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                      value={filterXaPhuongMaTinhThanh}
                      onChange={(e) => setFilterXaPhuongMaTinhThanh(e.target.value)}
                    >
                      <option value="">Tất cả tỉnh thành</option>
                      {tinhThanhList.map((tt) => (
                        <option key={tt.maTinhThanh} value={tt.maTinhThanh}>{tt.tenTinhThanh}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingXaPhuong ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : xaPhuongError ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{xaPhuongError}</p>
                    <Button variant="outline" size="sm" onClick={fetchXaPhuongList}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredAndSortedXaPhuongList.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">
                      {hasXaPhuongFilters ? "Không tìm thấy xã/phường nào phù hợp" : "Chưa có xã/phường nào trong hệ thống"}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                        <tr>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleXaPhuongSort("maXaPhuong")}
                          >
                            <div className="flex items-center gap-1">
                              Mã xã/phường
                              <XaPhuongSortIcon field="maXaPhuong" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleXaPhuongSort("tenXaPhuong")}
                          >
                            <div className="flex items-center gap-1">
                              Tên xã/phường
                              <XaPhuongSortIcon field="tenXaPhuong" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleXaPhuongSort("tinhThanh")}
                          >
                            <div className="flex items-center gap-1">
                              Tỉnh thành
                              <XaPhuongSortIcon field="tinhThanh" />
                            </div>
                          </th>
                          <th className="px-6 py-4 font-bold">Vùng sâu vùng xa</th>
                          <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredAndSortedXaPhuongList.map((xaPhuong) => (
                          <tr key={xaPhuong.maXaPhuong} className="bg-card hover:bg-accent/20 transition-colors group">
                            <td className="px-6 py-4 font-mono font-bold text-primary">{xaPhuong.maXaPhuong}</td>
                            <td className="px-6 py-4 font-medium text-foreground">{xaPhuong.tenXaPhuong}</td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              {xaPhuong.tinhThanh?.tenTinhThanh ?? "—"}
                            </td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              {xaPhuong.vungSauVungXa ? (
                                <Badge variant="secondary" className="text-xs">
                                  Có
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs">
                                  Không
                                </Badge>
                              )}
                            </td>
                            <td className="px-6 py-4 text-center">
                              <div className="flex justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleXaPhuongEdit(xaPhuong)}
                                  className="hover:bg-primary/10 hover:text-primary"
                                >
                                  <Edit className="size-4 mr-1" />
                                  Sửa
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeletingXaPhuong(xaPhuong)}
                                  className="hover:bg-destructive/10 hover:text-destructive"
                                  disabled={isDeletingXaPhuong}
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
            /* XaPhuong Add/Edit Form */
            <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  {editingXaPhuong && editingXaPhuong.maXaPhuong && editingXaPhuong.maXaPhuong !== "" ? <Edit className="size-5 text-primary" /> : <MapPin className="size-5 text-primary" />}
                  {editingXaPhuong && editingXaPhuong.maXaPhuong && editingXaPhuong.maXaPhuong !== "" ? "Chỉnh sửa xã/phường" : "Thêm xã/phường mới"}
                </CardTitle>
                <CardDescription>
                  {editingXaPhuong && editingXaPhuong.maXaPhuong && editingXaPhuong.maXaPhuong !== ""
                    ? `Đang chỉnh sửa xã/phường: ${editingXaPhuong.maXaPhuong} - ${editingXaPhuong.tenXaPhuong}`
                    : "Điền thông tin để tạo xã/phường mới"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleXaPhuongSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="xaPhuongMaXaPhuong">Mã xã/phường <span className="text-destructive">*</span></Label>
                      <Input
                        id="xaPhuongMaXaPhuong"
                        value={xaPhuongFormData.maXaPhuong}
                        onChange={(e) => setXaPhuongFormData(prev => ({ ...prev, maXaPhuong: e.target.value }))}
                        disabled={!!(editingXaPhuong && editingXaPhuong.maXaPhuong && editingXaPhuong.maXaPhuong !== "")}
                        aria-invalid={Boolean(xaPhuongFormErrors.maXaPhuong)}
                        className="border-primary/30"
                        placeholder="VD: XP001"
                      />
                      {xaPhuongFormErrors.maXaPhuong && (
                        <p className="text-xs text-destructive">{xaPhuongFormErrors.maXaPhuong}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="xaPhuongTenXaPhuong">Tên xã/phường <span className="text-destructive">*</span></Label>
                      <Input
                        id="xaPhuongTenXaPhuong"
                        value={xaPhuongFormData.tenXaPhuong}
                        onChange={(e) => setXaPhuongFormData(prev => ({ ...prev, tenXaPhuong: e.target.value }))}
                        aria-invalid={Boolean(xaPhuongFormErrors.tenXaPhuong)}
                        className="border-primary/30"
                        placeholder="VD: Phường 1"
                      />
                      {xaPhuongFormErrors.tenXaPhuong && (
                        <p className="text-xs text-destructive">{xaPhuongFormErrors.tenXaPhuong}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="xaPhuongMaTinhThanh">Tỉnh thành <span className="text-destructive">*</span></Label>
                      <select
                        id="xaPhuongMaTinhThanh"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive"
                        aria-invalid={Boolean(xaPhuongFormErrors.maTinhThanh)}
                        value={xaPhuongFormData.maTinhThanh}
                        onChange={(e) => setXaPhuongFormData(prev => ({ ...prev, maTinhThanh: e.target.value }))}
                      >
                        <option value="">-- Chọn tỉnh thành --</option>
                        {tinhThanhList.map((tt) => (
                          <option key={tt.maTinhThanh} value={tt.maTinhThanh}>
                            {tt.tenTinhThanh}
                          </option>
                        ))}
                      </select>
                      {xaPhuongFormErrors.maTinhThanh && (
                        <p className="text-xs text-destructive">{xaPhuongFormErrors.maTinhThanh}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="xaPhuongVungSauVungXa">Vùng sâu vùng xa</Label>
                      <div className="flex items-center space-x-2 pt-2">
                        <input
                          type="checkbox"
                          id="xaPhuongVungSauVungXa"
                          checked={xaPhuongFormData.vungSauVungXa}
                          onChange={(e) => setXaPhuongFormData(prev => ({ ...prev, vungSauVungXa: e.target.checked }))}
                          className="h-4 w-4 rounded border-primary/30 text-primary focus:ring-primary"
                        />
                        <Label htmlFor="xaPhuongVungSauVungXa" className="text-sm font-normal cursor-pointer">
                          Đánh dấu là vùng sâu vùng xa
                        </Label>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetXaPhuongForm()
                      }}
                      disabled={isSubmittingXaPhuong}
                    >
                      <X className="size-4 mr-1" />
                      Hủy
                    </Button>
                    <Button type="submit" disabled={isSubmittingXaPhuong}>
                      {isSubmittingXaPhuong ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang lưu...
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-1" />
                          {editingXaPhuong && editingXaPhuong.maXaPhuong && editingXaPhuong.maXaPhuong !== "" ? "Cập nhật" : "Thêm xã/phường"}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )
        )}

        {/* Delete Confirmation Dialogs */}
        {deletingTinhThanh && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="max-w-md w-full mx-4">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa tỉnh thành &quot;{deletingTinhThanh.tenTinhThanh}&quot; (Mã: {deletingTinhThanh.maTinhThanh})?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Hành động này không thể hoàn tác. Nếu tỉnh thành đang được sử dụng bởi xã/phường, bạn sẽ không thể xóa.
                </p>
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setDeletingTinhThanh(null)}
                    disabled={isDeletingTinhThanh}
                  >
                    Hủy
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleTinhThanhDelete(deletingTinhThanh)}
                    disabled={isDeletingTinhThanh}
                  >
                    {isDeletingTinhThanh ? (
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

        {deletingXaPhuong && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="max-w-md w-full mx-4">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa xã/phường &quot;{deletingXaPhuong.tenXaPhuong}&quot; (Mã: {deletingXaPhuong.maXaPhuong})?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Hành động này không thể hoàn tác. Nếu xã/phường đang được sử dụng bởi sinh viên, bạn sẽ không thể xóa.
                </p>
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setDeletingXaPhuong(null)}
                    disabled={isDeletingXaPhuong}
                  >
                    Hủy
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleXaPhuongDelete(deletingXaPhuong)}
                    disabled={isDeletingXaPhuong}
                  >
                    {isDeletingXaPhuong ? (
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

