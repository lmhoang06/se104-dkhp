export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-16 md:px-10 md:py-24">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
            CNPM - DKHP
          </p>
          <h1 className="text-3xl font-semibold leading-tight md:text-4xl">
            Hệ thống quản lý đăng ký học phần và thu học phí
          </h1>
          <p className="max-w-3xl text-base leading-7 text-muted-foreground md:text-lg">
            Nền tảng giúp sinh viên và quản trị viên tương tác, đăng ký học
            phần, theo dõi nghĩa vụ học phí, và quản lý thông tin học tập một
            cách nhất quán, an toàn.
          </p>
        </div>

        <div className="rounded-2xl border bg-card px-6 py-8 shadow-md md:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold text-card-foreground">
                Dành cho sinh viên
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground md:text-base">
                <li>• Đăng ký, xem và chỉnh sửa kế hoạch học tập.</li>
                <li>• Theo dõi tình trạng học phí và lịch thanh toán.</li>
                <li>• Nhận thông báo thời hạn, lịch học và kết quả đăng ký.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold text-card-foreground">
                Dành cho quản trị viên
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground md:text-base">
                <li>• Quản lý học phần, lớp mở và chỉ tiêu tuyển.</li>
                <li>• Phê duyệt đăng ký và xử lý thay đổi lịch học.</li>
                <li>• Theo dõi doanh thu, xuất báo cáo và hỗ trợ sinh viên.</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              href="/dang-nhap"
            >
              Đăng nhập hệ thống
            </a>
            <span className="inline-flex items-center rounded-lg border border-dashed border-muted px-3 py-2 text-xs font-medium text-muted-foreground">
              Truy cập công khai – xem thông tin chung
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
