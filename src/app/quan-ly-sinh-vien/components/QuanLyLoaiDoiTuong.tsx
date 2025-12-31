"use client"

import * as React from "react"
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
  Tag,
  Trash2,
} from "lucide-react"

import { getAuthenticatedFetch } from "@/lib/auth/client"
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

// Types
type DoiTuong = {
  maDoiTuong: string
  tenDoiTuong: string
  tiLeGiamHocPhi: number
}

type SortOrder = "asc" | "desc"
type DoiTuongSortField = "maDoiTuong" | "tenDoiTuong" | "tiLeGiamHocPhi"

type DoiTuongFormData = {
  maDoiTuong: string
  tenDoiTuong: string
  tiLeGiamHocPhi: number | ""
}

export default function QuanLyLoaiDoiTuong() {
  // List data state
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
    fetchDoiTuongList()
  }, [fetchDoiTuongList])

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

  const hasDoiTuongFilters = filterDoiTuongMaDoiTuong || filterDoiTuongTenDoiTuong

  const DoiTuongSortIcon = ({ field }: { field: DoiTuongSortField }) => {
    if (doiTuongSortField !== field) return null
    return doiTuongSortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  return (
    <>
      {editingDoiTuong === null ? (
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
      )}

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
    </>
  )
}

