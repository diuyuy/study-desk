"use client";

import { Button, Field, Input } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { AuthDivider, FormError } from "../../_components/auth-shell";
import { AFTER_AUTH_PATH } from "../../_components/constants";
import { GoogleAuthButton } from "../../_components/google-auth-button";
import { PasswordInput } from "../../_components/password-input";

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "이메일을 입력해 주세요.")
    .pipe(z.email("올바른 이메일 형식이 아니에요.")),
  password: z.string().min(1, "비밀번호를 입력해 주세요."),
});

type SignInValues = z.infer<typeof signInSchema>;
type FieldErrors = Partial<Record<keyof SignInValues, string>>;

function getSignInErrorMessage(error: { status?: number; code?: string }) {
  if (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401) {
    return "이메일 또는 비밀번호가 올바르지 않아요.";
  }
  if (error.code === "EMAIL_NOT_VERIFIED") {
    return "이메일 인증을 먼저 완료해 주세요.";
  }
  if (error.status === 429) {
    return "시도가 너무 많아요. 잠시 후 다시 시도해 주세요.";
  }
  return "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

export function SignInForm() {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [emailPending, setEmailPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);

  const isPending = emailPending || googlePending;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: formData.get("email") ?? "",
      password: formData.get("password") ?? "",
    });

    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      setFieldErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      });
      return;
    }

    setFieldErrors({});
    setEmailPending(true);

    const { error } = await authClient.signIn.email(parsed.data);

    if (error) {
      setFormError(getSignInErrorMessage(error));
      setEmailPending(false);
      return;
    }

    // 사용자가 바뀌는 이동은 전체 페이지 로드로 한다. cacheComponents 환경에서는 클라이언트 이동 시
    // 이전 화면이 Activity 로 보존되어 이전 사용자의 상태가 남을 수 있기 때문이다.
    // 페이지가 바뀔 때까지 pending 상태를 유지해 중복 제출을 막는다.
    window.location.replace(AFTER_AUTH_PATH);
  };

  const clearFieldError = (name: keyof SignInValues) => {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={formError} />

        <Field htmlFor="email" label="이메일" error={fieldErrors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            required
            disabled={isPending}
            invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? "email-message" : undefined}
            onChange={() => clearFieldError("email")}
          />
        </Field>

        <Field htmlFor="password" label="비밀번호" error={fieldErrors.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="비밀번호를 입력하세요"
            required
            disabled={isPending}
            invalid={!!fieldErrors.password}
            aria-describedby={
              fieldErrors.password ? "password-message" : undefined
            }
            onChange={() => clearFieldError("password")}
          />
        </Field>

        <Button
          type="submit"
          size="lg"
          className="mt-2 w-full"
          loading={emailPending}
          disabled={isPending}
        >
          로그인
        </Button>
      </form>

      <AuthDivider />

      <GoogleAuthButton
        label="Google로 계속하기"
        errorCallbackURL="/sign-in"
        disabled={isPending}
        onPendingChange={setGooglePending}
      />
    </div>
  );
}
