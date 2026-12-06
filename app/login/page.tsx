import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-sky-700">kazakh-learn</p>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Вход
        </h1>
        <p className="text-sm text-zinc-600">Сайт личный. Введи свой пароль.</p>
      </header>
      <LoginForm />
    </main>
  );
}
