export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="light-form-surface min-h-screen bg-white text-jar-charcoal">
      {children}
    </div>
  );
}
