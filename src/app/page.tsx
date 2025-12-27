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
            Nền tảng giúp sinh viên đăng ký học phần, thanh toán học phí một cách dễ dàng.
            Đồng thời, quản trị viên có thể quản lý học phí, 
            sinh viên cùng hệ thống đăng ký học phần một cách dễ dàng.
          </p>
        </div>
      </div>
    </main>
  );
}
