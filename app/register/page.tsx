import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-6">
      <header className="flex flex-col gap-2">
        <p className="-rotate-2 self-start font-hand text-3xl leading-none text-accent" lang="kk">
          Танысайық!
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="hl">Регистрация</span>
        </h1>
        <p className="text-sm text-muted">
          У каждого свои тексты и слова, другие их не видят.
        </p>
      </header>
      <RegisterForm />
    </main>
  );
}
