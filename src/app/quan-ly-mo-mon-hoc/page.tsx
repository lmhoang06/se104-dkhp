"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  BookOpen,
  Plus,
  Loader2, 
  AlertCircle,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Save,
  Calendar,
  CheckSquare,
  Square,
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
type LoaiMonHoc = {
  maLoaiMonHoc: string
  tenLoaiMonHoc: string
}

type MonHoc = {
  maMonHoc: string
  tenMonHoc: string
  soTiet: number
  maLoaiMonHoc: string
  loaiMonHoc: LoaiMonHoc | null
}

type MonHocMo = {
  maHocKy: string
  namHoc: number
  maMonHoc: string
  monHoc: MonHoc | null
}

type HocKy = {
  maHocKy: string
  tenHocKy: string
}

type ViewType = "danh-sach" | "them-moi"
type SortOrder = "asc" | "desc"
type SortField = "maMonHoc" | "tenMonHoc"

export default function QuanLyMoMonHocPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")

  // HocKy-NamHoc selection state (for viewing)
  const [namHocList, setNamHocList] = React.useState<number[]>([])
  const [hocKyList, setHocKyList] = React.useState<HocKy[]>([])
  const [selectedNamHoc, setSelectedNamHoc] = React.useState<number | "">("")
  const [selectedHocKy, setSelectedHocKy] = React.useState<string>("")
  const [isLoadingNamHoc, setIsLoadingNamHoc] = React.useState(false)
  const [isLoadingHocKy, setIsLoadingHocKy] = React.useState(false)


  // List data state
  const [monHocMoList, setMonHocMoList] = React.useState<MonHocMo[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Available MonHoc for adding
  const [availableMonHoc, setAvailableMonHoc] = React.useState<MonHoc[]>([])
  const [isLoadingMonHoc, setIsLoadingMonHoc] = React.useState(false)

  // Filter state
  const [filterMaMonHoc, setFilterMaMonHoc] = React.useState("")
  const [filterTenMonHoc, setFilterTenMonHoc] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<SortField>("maMonHoc")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("asc")

  // Add form state - support multiple selection
  const [selectedMonHocToAdd, setSelectedMonHocToAdd] = React.useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [searchMonHoc, setSearchMonHoc] = React.useState("")

  // Delete confirmation state - support multiple selection
  const [selectedMonHocMoToDelete, setSelectedMonHocMoToDelete] = React.useState<string[]>([])
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false)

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

  // Fetch NamHoc list
  const fetchNamHocList = React.useCallback(async () => {
    setIsLoadingNamHoc(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/danh-sach-nam-hoc")

      if (!response.ok) {
        return
      }

      const data = await response.json()
      setNamHocList(data.data ?? [])
    } catch {
      // Silently fail
    } finally {
      setIsLoadingNamHoc(false)
    }
  }, [])

  // Fetch HocKy list
  const fetchHocKyList = React.useCallback(async (namHoc: number) => {
    if (!namHoc) {
      setHocKyList([])
      setSelectedHocKy("")
      return
    }

    setIsLoadingHocKy(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/danh-sach-hoc-ky?namHoc=${namHoc}`)

      if (!response.ok) {
        setHocKyList([])
        setSelectedHocKy("")
        return
      }

      const data = await response.json()
      setHocKyList(data.data ?? [])
      // Auto-select first HocKy if available
      if (data.data && data.data.length > 0) {
        setSelectedHocKy(data.data[0].maHocKy)
      } else {
        setSelectedHocKy("")
      }
    } catch {
      setHocKyList([])
      setSelectedHocKy("")
    } finally {
      setIsLoadingHocKy(false)
    }
  }, [])

  // Fetch MonHocMo list
  const fetchMonHocMoList = React.useCallback(async () => {
    if (!selectedHocKy || !selectedNamHoc || typeof selectedNamHoc !== "number") {
      setMonHocMoList([])
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(
        `/api/quan-ly-mon-hoc-mo?maHocKy=${encodeURIComponent(selectedHocKy)}&namHoc=${selectedNamHoc}`
      )

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách môn học mở")
        setMonHocMoList([])
        return
      }

      const data = await response.json()
      setMonHocMoList(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
      setMonHocMoList([])
    } finally {
      setIsLoading(false)
    }
  }, [selectedHocKy, selectedNamHoc])

  // Current HocKy and NamHoc (from environment variables, set from POST response)
  const [currentHocKy, setCurrentHocKy] = React.useState<string>("")
  const [currentNamHoc, setCurrentNamHoc] = React.useState<number | null>(null)
  const [isLoadingCurrent, setIsLoadingCurrent] = React.useState(false)

  // Fetch current HocKy and NamHoc immediately when add view opens
  // Actively fetch from API endpoint
  const fetchCurrentHocKyNamHoc = React.useCallback(async () => {
    if (currentHocKy && currentNamHoc) return // Already have it
    
    setIsLoadingCurrent(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      // Actively fetch current HocKy and NamHoc from API
      const response = await authenticatedFetch("/api/quan-ly-mon-hoc-mo?current=true")

      if (!response.ok) {
        return
      }

      const data = await response.json().catch(() => null)
      // Get current HocKy and NamHoc from response
      if (data?.data?.maHocKy && data?.data?.namHoc) {
        setCurrentHocKy(data.data.maHocKy)
        setCurrentNamHoc(data.data.namHoc)
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingCurrent(false)
    }
  }, [currentHocKy, currentNamHoc])

  // Fetch available MonHoc for adding (for current HocKy-NamHoc)
  const fetchAvailableMonHoc = React.useCallback(async () => {
    setIsLoadingMonHoc(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      // Fetch all MonHoc
      const monHocResponse = await authenticatedFetch("/api/mon-hoc")
      if (!monHocResponse.ok) {
        setAvailableMonHoc([])
        return
      }
      const monHocData = await monHocResponse.json()

      // If we have current HocKy and NamHoc, filter out already added ones
      if (currentHocKy && currentNamHoc) {
        const monHocMoResponse = await authenticatedFetch(
          `/api/quan-ly-mon-hoc-mo?maHocKy=${encodeURIComponent(currentHocKy)}&namHoc=${currentNamHoc}`
        )
        
        let existingMaMonHoc = new Set<string>()
        if (monHocMoResponse.ok) {
          const monHocMoData = await monHocMoResponse.json()
          existingMaMonHoc = new Set((monHocMoData.data ?? []).map((item: MonHocMo) => item.maMonHoc))
        }

        // Filter out courses already in current MonHocMo list
        const available = (monHocData.data ?? []).filter((m: MonHoc) => !existingMaMonHoc.has(m.maMonHoc))
        setAvailableMonHoc(available)
      } else {
        // Show all MonHoc if we don't have current HocKy/NamHoc yet
        setAvailableMonHoc(monHocData.data ?? [])
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingMonHoc(false)
    }
  }, [currentHocKy, currentNamHoc])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchNamHocList()
    }
  }, [isAuthenticated, fetchNamHocList])

  React.useEffect(() => {
    if (selectedNamHoc && typeof selectedNamHoc === "number") {
      fetchHocKyList(selectedNamHoc)
    } else {
      setHocKyList([])
      setSelectedHocKy("")
    }
  }, [selectedNamHoc, fetchHocKyList])

  React.useEffect(() => {
    if (selectedHocKy && selectedNamHoc && typeof selectedNamHoc === "number") {
      fetchMonHocMoList()
    } else {
      setMonHocMoList([])
    }
  }, [selectedHocKy, selectedNamHoc, fetchMonHocMoList])

  React.useEffect(() => {
    if (isAuthenticated && activeView === "them-moi") {
      fetchCurrentHocKyNamHoc()
      fetchAvailableMonHoc()
    }
  }, [isAuthenticated, activeView, fetchCurrentHocKyNamHoc, fetchAvailableMonHoc])

  // Handle NamHoc change
  const handleNamHocChange = (namHoc: string) => {
    if (namHoc === "") {
      setSelectedNamHoc("")
      setSelectedHocKy("")
      setMonHocMoList([])
    } else {
      setSelectedNamHoc(parseInt(namHoc, 10))
    }
  }

  // Filter and sort MonHocMo
  const filteredAndSortedMonHocMo = React.useMemo(() => {
    let result = [...monHocMoList]

    // Apply filters
    if (filterMaMonHoc) {
      result = result.filter(item => 
        item.maMonHoc.toLowerCase().includes(filterMaMonHoc.toLowerCase())
      )
    }
    if (filterTenMonHoc) {
      result = result.filter(item => 
        item.monHoc?.tenMonHoc.toLowerCase().includes(filterTenMonHoc.toLowerCase()) ?? false
      )
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal: string
      let bVal: string
      if (sortField === "maMonHoc") {
        aVal = a.maMonHoc
        bVal = b.maMonHoc
      } else {
        aVal = a.monHoc?.tenMonHoc ?? ""
        bVal = b.monHoc?.tenMonHoc ?? ""
      }
      const compare = aVal.localeCompare(bVal)
      return sortOrder === "asc" ? compare : -compare
    })

    return result
  }, [monHocMoList, filterMaMonHoc, filterTenMonHoc, sortField, sortOrder])

  // Handle sort change
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }


  // Handle delete multiple MonHocMo
  const handleDelete = async () => {
    if (selectedMonHocMoToDelete.length === 0) return

    setIsDeleting(true)
    let successCount = 0
    let failCount = 0

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      // Get HocKy and NamHoc from first selected item (they should all be the same)
      const firstItem = monHocMoList.find(item => selectedMonHocMoToDelete.includes(item.maMonHoc))
      if (!firstItem) {
        toast.error("Không tìm thấy môn học để xóa")
        return
      }

      // Delete each MonHocMo sequentially
      for (const maMonHoc of selectedMonHocMoToDelete) {
        try {
          const response = await authenticatedFetch(
            `/api/quan-ly-mon-hoc-mo?maHocKy=${encodeURIComponent(firstItem.maHocKy)}&namHoc=${firstItem.namHoc}&maMonHoc=${encodeURIComponent(maMonHoc)}`,
            { method: "DELETE" }
          )

          const data = await response.json().catch(() => null)
          if (response.ok) {
            successCount++
          } else {
            failCount++
            console.error(`Failed to delete ${maMonHoc}:`, data?.message)
          }
        } catch (error) {
          failCount++
          console.error(`Error deleting ${maMonHoc}:`, error)
        }
      }

      // Show results
      if (successCount > 0 && failCount === 0) {
        toast.success(`Đã xóa thành công ${successCount} môn học!`)
      } else if (successCount > 0 && failCount > 0) {
        toast.warning(`Đã xóa thành công ${successCount} môn học, ${failCount} môn học thất bại`)
      } else {
        toast.error("Không thể xóa môn học nào")
        return
      }

      setSelectedMonHocMoToDelete([])
      setShowDeleteDialog(false)
      await fetchMonHocMoList()
      if (activeView === "them-moi") {
        await fetchAvailableMonHoc()
      }
    } catch {
      toast.error("Lỗi khi xóa môn học")
    } finally {
      setIsDeleting(false)
    }
  }

  // Toggle MonHocMo selection for deletion
  const toggleMonHocMoSelection = (maMonHoc: string) => {
    setSelectedMonHocMoToDelete(prev => 
      prev.includes(maMonHoc) 
        ? prev.filter(m => m !== maMonHoc)
        : [...prev, maMonHoc]
    )
  }

  // Select all MonHocMo in list
  const selectAllMonHocMo = () => {
    setSelectedMonHocMoToDelete(filteredAndSortedMonHocMo.map(item => item.maMonHoc))
  }

  // Deselect all MonHocMo
  const deselectAllMonHocMo = () => {
    setSelectedMonHocMoToDelete([])
  }

  // Handle add multiple MonHoc
  const handleAddMonHoc = async () => {
    if (selectedMonHocToAdd.length === 0) {
      toast.error("Vui lòng chọn ít nhất một môn học")
      return
    }

    setIsSubmitting(true)
    let successCount = 0
    let failCount = 0
    let currentHocKyFromResponse = ""
    let currentNamHocFromResponse: number | null = null

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      // Add each MonHoc sequentially
      for (const maMonHoc of selectedMonHocToAdd) {
        try {
          const response = await authenticatedFetch("/api/quan-ly-mon-hoc-mo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              maMonHoc: maMonHoc,
            }),
          })

          const data = await response.json().catch(() => null)
          if (response.ok) {
            successCount++
            // Get current HocKy and NamHoc from first successful response
            if (data.data && !currentHocKyFromResponse) {
              currentHocKyFromResponse = data.data.maHocKy
              currentNamHocFromResponse = data.data.namHoc
            }
          } else {
            failCount++
            console.error(`Failed to add ${maMonHoc}:`, data?.message)
          }
        } catch (error) {
          failCount++
          console.error(`Error adding ${maMonHoc}:`, error)
        }
      }

      // Update current HocKy and NamHoc if we got them
      if (currentHocKyFromResponse && currentNamHocFromResponse) {
        setCurrentHocKy(currentHocKyFromResponse)
        setCurrentNamHoc(currentNamHocFromResponse)
      }

      // Show results
      if (successCount > 0 && failCount === 0) {
        toast.success(`Đã thêm thành công ${successCount} môn học!`)
      } else if (successCount > 0 && failCount > 0) {
        toast.warning(`Đã thêm thành công ${successCount} môn học, ${failCount} môn học thất bại`)
      } else {
        toast.error("Không thể thêm môn học nào")
        return
      }

      setSelectedMonHocToAdd([])
      
      // Refresh MonHocMo list if viewing the current HocKy-NamHoc
      if (currentHocKyFromResponse && currentNamHocFromResponse && 
          selectedHocKy === currentHocKyFromResponse && selectedNamHoc === currentNamHocFromResponse) {
        await fetchMonHocMoList()
      }
      
      // Refresh available MonHoc list
      await fetchAvailableMonHoc()
    } catch {
      toast.error("Lỗi khi thêm môn học")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Toggle MonHoc selection for adding
  const toggleMonHocSelection = (maMonHoc: string) => {
    setSelectedMonHocToAdd(prev => 
      prev.includes(maMonHoc) 
        ? prev.filter(m => m !== maMonHoc)
        : [...prev, maMonHoc]
    )
  }

  // Select all available MonHoc (filtered by search)
  const selectAllMonHoc = () => {
    const filtered = availableMonHoc.filter((m) => {
      if (!searchMonHoc.trim()) return true
      const searchLower = searchMonHoc.toLowerCase()
      return (
        m.maMonHoc.toLowerCase().includes(searchLower) ||
        m.tenMonHoc.toLowerCase().includes(searchLower)
      )
    })
    setSelectedMonHocToAdd(prev => {
      const newSelection = [...prev]
      filtered.forEach(m => {
        if (!newSelection.includes(m.maMonHoc)) {
          newSelection.push(m.maMonHoc)
        }
      })
      return newSelection
    })
  }

  // Deselect all MonHoc
  const deselectAllMonHoc = () => {
    setSelectedMonHocToAdd([])
  }

  // Clear filters
  const clearFilters = () => {
    setFilterMaMonHoc("")
    setFilterTenMonHoc("")
  }

  const hasFilters = filterMaMonHoc || filterTenMonHoc

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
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
              Quản lý mở môn học
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem và quản lý danh sách môn học mở theo học kỳ và năm học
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
              onClick={() => setActiveView("danh-sach")}
            >
              <BookOpen className="size-4 mr-2" />
              Danh sách
            </Button>
            <Button 
              variant={activeView === "them-moi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "them-moi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => setActiveView("them-moi")}
            >
              <Plus className="size-4 mr-2" />
              Thêm mới
            </Button>
          </div>
        </div>

        {activeView === "danh-sach" ? (
          <>
            {/* HocKy-NamHoc Selector - Only for list view */}
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="size-5 text-primary" />
                  Chọn học kỳ và năm học
                </CardTitle>
                <CardDescription>
                  Chọn học kỳ và năm học để xem danh sách môn học mở
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="namHoc">Năm học <span className="text-destructive">*</span></Label>
                    {isLoadingNamHoc ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin text-primary/60" />
                        <span className="text-sm text-muted-foreground">Đang tải...</span>
                      </div>
                    ) : (
                      <select
                        id="namHoc"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        value={selectedNamHoc}
                        onChange={(e) => handleNamHocChange(e.target.value)}
                      >
                        <option value="">-- Chọn năm học --</option>
                        {namHocList.map((namHoc) => (
                          <option key={namHoc} value={namHoc}>
                            {namHoc}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hocKy">Học kỳ <span className="text-destructive">*</span></Label>
                    {isLoadingHocKy ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin text-primary/60" />
                        <span className="text-sm text-muted-foreground">Đang tải...</span>
                      </div>
                    ) : (
                      <select
                        id="hocKy"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        value={selectedHocKy}
                        onChange={(e) => setSelectedHocKy(e.target.value)}
                        disabled={!selectedNamHoc || typeof selectedNamHoc !== "number"}
                      >
                        <option value="">-- Chọn học kỳ --</option>
                        {hocKyList.map((hocKy) => (
                          <option key={hocKy.maHocKy} value={hocKy.maHocKy}>
                            {hocKy.maHocKy} - {hocKy.tenHocKy}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* View 1: MonHocMo List */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <BookOpen className="size-5 text-primary" />
                      Danh sách môn học mở
                    </CardTitle>
                    <CardDescription>
                      {selectedHocKy && selectedNamHoc && typeof selectedNamHoc === "number"
                        ? `Học kỳ: ${selectedHocKy} - Năm học: ${selectedNamHoc} | Tổng cộng ${filteredAndSortedMonHocMo.length} môn học${selectedMonHocMoToDelete.length > 0 ? ` | Đã chọn ${selectedMonHocMoToDelete.length}` : ""}`
                        : "Vui lòng chọn học kỳ và năm học"
                      }
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedMonHocMoToDelete.length > 0 && (
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => setShowDeleteDialog(true)}
                      >
                        <Trash2 className="size-4 mr-1" />
                        Xóa ({selectedMonHocMoToDelete.length})
                      </Button>
                    )}
                    {hasFilters && (
                      <Button variant="ghost" size="sm" onClick={clearFilters}>
                        <X className="size-4 mr-1" />
                        Xóa bộ lọc
                      </Button>
                    )}
                  </div>
                </div>
                
                {/* Filters */}
                {selectedHocKy && selectedNamHoc && typeof selectedNamHoc === "number" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Mã môn học..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterMaMonHoc}
                        onChange={(e) => setFilterMaMonHoc(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Tên môn học..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={filterTenMonHoc}
                        onChange={(e) => setFilterTenMonHoc(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!selectedHocKy || !selectedNamHoc || typeof selectedNamHoc !== "number" ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    Vui lòng chọn học kỳ và năm học để xem danh sách môn học mở
                  </p>
                </div>
              ) : isLoading ? (
                <div className="py-20 flex justify-center">
                  <Loader2 className="size-8 animate-spin text-primary/60" />
                </div>
              ) : error ? (
                <div className="py-20 text-center space-y-3">
                  <AlertCircle className="size-10 text-destructive mx-auto" />
                  <p className="text-destructive font-medium">{error}</p>
                  <Button variant="outline" size="sm" onClick={fetchMonHocMoList}>
                    Thử lại
                  </Button>
                </div>
              ) : filteredAndSortedMonHocMo.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    {hasFilters ? "Không tìm thấy môn học nào phù hợp" : "Chưa có môn học nào được mở trong học kỳ này"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                      <tr>
                        <th className="px-6 py-4 font-bold w-12">
                          <div className="flex items-center justify-center">
                            <button
                              onClick={() => {
                                if (selectedMonHocMoToDelete.length === filteredAndSortedMonHocMo.length) {
                                  deselectAllMonHocMo()
                                } else {
                                  selectAllMonHocMo()
                                }
                              }}
                              className="hover:bg-accent/20 rounded p-1 transition-colors"
                            >
                              {selectedMonHocMoToDelete.length === filteredAndSortedMonHocMo.length && filteredAndSortedMonHocMo.length > 0 ? (
                                <CheckSquare className="size-4 text-primary" />
                              ) : (
                                <Square className="size-4 text-muted-foreground" />
                              )}
                            </button>
                          </div>
                        </th>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("maMonHoc")}
                        >
                          <div className="flex items-center gap-1">
                            Mã môn học
                            <SortIcon field="maMonHoc" />
                          </div>
                        </th>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("tenMonHoc")}
                        >
                          <div className="flex items-center gap-1">
                            Tên môn học
                            <SortIcon field="tenMonHoc" />
                          </div>
                        </th>
                        <th className="px-6 py-4 font-bold">Số tiết</th>
                        <th className="px-6 py-4 font-bold">Loại môn học</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredAndSortedMonHocMo.map((item) => {
                        const isSelected = selectedMonHocMoToDelete.includes(item.maMonHoc)
                        return (
                          <tr 
                            key={`${item.maHocKy}-${item.namHoc}-${item.maMonHoc}`} 
                            className={`bg-card hover:bg-accent/20 transition-colors group ${isSelected ? "bg-primary/5" : ""}`}
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center">
                                <button
                                  onClick={() => toggleMonHocMoSelection(item.maMonHoc)}
                                  className="hover:bg-accent/20 rounded p-1 transition-colors"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="size-4 text-primary" />
                                  ) : (
                                    <Square className="size-4 text-muted-foreground" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4 font-mono font-bold text-primary">{item.maMonHoc}</td>
                            <td className="px-6 py-4 font-medium text-foreground">{item.monHoc?.tenMonHoc ?? "—"}</td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              <Badge variant="secondary" className="text-xs">
                                {item.monHoc?.soTiet ?? 0} tiết
                              </Badge>
                            </td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              {item.monHoc?.loaiMonHoc?.tenLoaiMonHoc ?? "—"}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
          </>
        ) : (
          /* View 2: Add MonHoc Form */
          <>
            {/* Current HocKy-NamHoc Display - Only for add view */}
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="size-5 text-primary" />
                  Học kỳ và năm học hiện tại
                </CardTitle>
                <CardDescription>
                  {currentHocKy && currentNamHoc ? (
                    `Học kỳ: ${currentHocKy} - Năm học: ${currentNamHoc}`
                  ) : (
                    "Đang tải thông tin học kỳ và năm học hiện tại..."
                  )}
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="size-5 text-primary" />
                  Thêm môn học vào danh sách môn học mở
                </CardTitle>
                <CardDescription>
                  {currentHocKy && currentNamHoc ? (
                    `Môn học sẽ được thêm vào học kỳ: ${currentHocKy} - Năm học: ${currentNamHoc}${selectedMonHocToAdd.length > 0 ? ` | Đã chọn ${selectedMonHocToAdd.length} môn học` : ""}`
                  ) : (
                    "Môn học sẽ được thêm vào học kỳ và năm học hiện tại (từ cấu hình hệ thống)"
                  )}
                </CardDescription>
              </CardHeader>
            <CardContent className="pt-6">
              {isLoadingMonHoc ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="size-8 animate-spin text-primary/60" />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Chọn môn học <span className="text-destructive">*</span></Label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={selectAllMonHoc}
                          disabled={availableMonHoc.length === 0}
                        >
                          Chọn tất cả
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={deselectAllMonHoc}
                          disabled={selectedMonHocToAdd.length === 0}
                        >
                          Bỏ chọn tất cả
                        </Button>
                      </div>
                    </div>
                    {/* Search field */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Tìm kiếm môn học (mã hoặc tên)..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={searchMonHoc}
                        onChange={(e) => setSearchMonHoc(e.target.value)}
                      />
                    </div>
                    {availableMonHoc.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4">
                        Tất cả môn học đã được thêm vào danh sách môn học mở
                      </p>
                    ) : (
                      <div className="border border-border rounded-lg max-h-96 overflow-y-auto">
                        <div className="divide-y divide-border">
                          {availableMonHoc
                            .filter((m) => {
                              if (!searchMonHoc.trim()) return true
                              const searchLower = searchMonHoc.toLowerCase()
                              return (
                                m.maMonHoc.toLowerCase().includes(searchLower) ||
                                m.tenMonHoc.toLowerCase().includes(searchLower)
                              )
                            })
                            .map((m) => {
                            const isSelected = selectedMonHocToAdd.includes(m.maMonHoc)
                            return (
                              <div
                                key={m.maMonHoc}
                                className={`p-3 hover:bg-accent/20 transition-colors cursor-pointer flex items-center gap-3 ${isSelected ? "bg-primary/5" : ""}`}
                                onClick={() => toggleMonHocSelection(m.maMonHoc)}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    toggleMonHocSelection(m.maMonHoc)
                                  }}
                                  className="flex-shrink-0"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="size-5 text-primary" />
                                  ) : (
                                    <Square className="size-5 text-muted-foreground" />
                                  )}
                                </button>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-primary">{m.maMonHoc}</span>
                                    <span className="font-medium text-foreground">{m.tenMonHoc}</span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="secondary" className="text-xs">
                                      {m.soTiet} tiết
                                    </Badge>
                                    {m.loaiMonHoc && (
                                      <span className="text-xs text-muted-foreground">
                                        {m.loaiMonHoc.tenLoaiMonHoc}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                        {availableMonHoc.filter((m) => {
                          if (!searchMonHoc.trim()) return false
                          const searchLower = searchMonHoc.toLowerCase()
                          return (
                            m.maMonHoc.toLowerCase().includes(searchLower) ||
                            m.tenMonHoc.toLowerCase().includes(searchLower)
                          )
                        }).length === 0 && searchMonHoc.trim() && (
                          <div className="py-8 text-center">
                            <p className="text-sm text-muted-foreground">
                              Không tìm thấy môn học nào phù hợp với "{searchMonHoc}"
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSelectedMonHocToAdd([])
                        setActiveView("danh-sach")
                      }}
                      disabled={isSubmitting}
                    >
                      <X className="size-4 mr-1" />
                      Hủy
                    </Button>
                    <Button 
                      onClick={handleAddMonHoc}
                      disabled={isSubmitting || selectedMonHocToAdd.length === 0 || availableMonHoc.length === 0}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang thêm...
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-1" />
                          Thêm {selectedMonHocToAdd.length > 0 ? `(${selectedMonHocToAdd.length})` : ""} môn học
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          </>
        )}

        {/* Delete Confirmation Dialog */}
        {showDeleteDialog && selectedMonHocMoToDelete.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <Card className="w-full max-w-md mx-4 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  {selectedMonHocMoToDelete.length === 1
                    ? "Bạn có chắc chắn muốn xóa môn học này khỏi danh sách môn học mở?"
                    : `Bạn có chắc chắn muốn xóa ${selectedMonHocMoToDelete.length} môn học khỏi danh sách môn học mở?`
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-accent/50 p-4 rounded-lg mb-4 max-h-48 overflow-y-auto">
                  {selectedMonHocMoToDelete.length === 1 ? (
                    (() => {
                      const item = monHocMoList.find(i => selectedMonHocMoToDelete.includes(i.maMonHoc))
                      return item ? (
                        <>
                          <p className="font-medium">{item.maMonHoc}</p>
                          <p className="text-muted-foreground text-sm">{item.monHoc?.tenMonHoc ?? "—"}</p>
                          <p className="text-muted-foreground text-xs mt-1">
                            Học kỳ: {item.maHocKy} - Năm học: {item.namHoc}
                          </p>
                        </>
                      ) : null
                    })()
                  ) : (
                    <div className="space-y-2">
                      {selectedMonHocMoToDelete.map((maMonHoc) => {
                        const item = monHocMoList.find(i => i.maMonHoc === maMonHoc)
                        return item ? (
                          <div key={maMonHoc} className="text-sm">
                            <span className="font-mono font-bold text-primary">{item.maMonHoc}</span>
                            <span className="text-muted-foreground ml-2">{item.monHoc?.tenMonHoc ?? "—"}</span>
                          </div>
                        ) : null
                      })}
                    </div>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  Hành động này không thể hoàn tác. {selectedMonHocMoToDelete.length === 1 ? "Môn học sẽ" : "Các môn học sẽ"} bị xóa khỏi danh sách môn học mở của học kỳ này.
                </p>
              </CardContent>
              <div className="flex justify-end gap-3 p-6 pt-0">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false)
                    setSelectedMonHocMoToDelete([])
                  }}
                  disabled={isDeleting}
                >
                  Hủy
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="size-4 mr-1 animate-spin" />
                      Đang xóa...
                    </>
                  ) : (
                    <>
                      <Trash2 className="size-4 mr-1" />
                      Xóa {selectedMonHocMoToDelete.length > 1 ? `${selectedMonHocMoToDelete.length} môn học` : "môn học"}
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

