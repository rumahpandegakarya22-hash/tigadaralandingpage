// Login password sudah dimatikan: sesi admin hanya dibuat lewat tiket SSO dari dashboard (app/admin/sso).
export default function AdminLoginPage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-surface-soft/40 p-4">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-md border border-hairline bg-canvas p-8">
        <div>
          <h1 className="font-heading text-xl font-bold text-ink">Admin Kost Tiga Dara</h1>
          <p className="mt-1 text-sm text-ink">
            Masuk lewat dashboard, lalu pilih menu &quot;Setting Landing Page&quot;.
          </p>
        </div>
        <a href="https://dashboard.kosttigadara.my.id" className="text-sm font-semibold text-ink underline">
          Buka dashboard
        </a>
      </div>
    </div>
  );
}
