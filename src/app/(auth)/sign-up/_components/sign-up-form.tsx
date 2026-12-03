"use client";

import { Button, Field, Input } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { AuthDivider, FormError } from "../../_components/auth-shell";
import {
  AFTER_AUTH_PATH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "../../_components/constants";
import { GoogleAuthButton } from "../../_components/google-auth-button";
import { PasswordInput } from "../../_components/password-input";

const signUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "이름을 입력해 주세요.")
      .max(50, "이름은 50자 이하로 입력해 주세요."),
    email: z
      .string()
      .trim()
      .min(1, "이메일을 입력해 주세요.")
      .pipe(z.email("올바른 이메일 형식이 아니에요.")),
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 해요.`,
      )
      .max(
        PASSWORD_MAX_LENGTH,
        `비밀번호는 ${PASSWORD_MAX_LENGTH}자 이하여야 해요.`,
      ),
    passwordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "비밀번호가 일치하지 않아요.",
  });

type SignUpValues = z.infer<typeof signUpSchema>;
type FieldName = keyof SignUpValues;
type FieldErrors = Partial<Record<FieldName, string>>;

/** 서버 오류 중 특정 입력과 연결되는 것은 필드 오류로, 나머지는 폼 오류로 돌려준다 */
function mapSignUpError(error: { status?: number; code?: string }): {
  field?: FieldName;
  message: string;
} {
  switch (error.code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return { field: "email", message: "이미 가입된 이메일이에요." };
    case "INVALID_EMAIL":
      return { field: "email", message: "올바른 이메일 형식이 아니에요." };
    case "PASSWORD_TOO_SHORT":
      return {
        field: "password",
        message: `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 해요.`,
      };
    case "PASSWORD_TOO_LONG":
      return {
        field: "password",
        message: `비밀번호는 ${PASSWORD_MAX_LENGTH}자 이하여야 해요.`,
      };
  }
  if (error.status === 429) {
    return { message: "시도가 너무 많아요. 잠시 후 다시 시도해 주세요." };
  }
  return { message: "가입하지 못했어요. 잠시 후 다시 시도해 주세요." };
}

export function SignUpForm() {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [emailPending, setEmailPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);

  const isPending = emailPending || googlePending;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: formData.get("name") ?? "",
      email: formData.get("email") ?? "",
      password: formData.get("password") ?? "",
      passwordConfirm: formData.get("passwordConfirm") ?? "",
    });

    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      setFieldErrors({
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
        passwordConfirm: fieldErrors.passwordConfirm?.[0],
      });
      return;
    }

    setFieldErrors({});
    setEmailPending(true);

    const { name, email, password } = parsed.data;
    const { error } = await authClient.signUp.email({ name, email, password });

    if (error) {
      const { field, message } = mapSignUpError(error);
      if (field) {
        setFieldErrors({ [field]: message });
      } else {
        setFormError(message);
      }
      setEmailPending(false);
      return;
    }

    // better-auth 는 기본적으로 가입 직후 세션을 만들어 준다.
    // 사용자가 바뀌는 이동은 전체 페이지 로드로 한다. cacheComponents 환경에서는 클라이언트 이동 시
    // 이전 화면이 Activity 로 보존되어 이전 사용자의 상태가 남을 수 있기 때문이다.
    // 페이지가 바뀔 때까지 pending 상태를 유지해 중복 제출을 막는다.
    window.location.replace(AFTER_AUTH_PATH);
  };

  const clearFieldError = (name: FieldName) => {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const inputProps = (name: FieldName) => ({
    id: name,
    name,
    required: true,
    disabled: isPending,
    invalid: !!fieldErrors[name],
    "aria-describedby": fieldErrors[name] ? `${name}-message` : undefined,
    onChange: () => clearFieldError(name),
  });

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={formError} />

        <Field htmlFor="name" label="이름" error={fieldErrors.name}>
          <Input
            {...inputProps("name")}
            type="text"
            autoComplete="name"
            placeholder="홍길동"
          />
        </Field>

        <Field htmlFor="email" label="이메일" error={fieldErrors.email}>
          <Input
            {...inputProps("email")}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
          />
        </Field>

        <Field
          htmlFor="password"
          label="비밀번호"
          hint={`${PASSWORD_MIN_LENGTH}자 이상 입력해 주세요.`}
          error={fieldErrors.password}
        >
          <PasswordInput
            {...inputProps("password")}
            autoComplete="new-password"
            aria-describedby="password-message"
            placeholder="비밀번호를 입력하세요"
          />
        </Field>

        <Field
          htmlFor="passwordConfirm"
          label="비밀번호 확인"
          error={fieldErrors.passwordConfirm}
        >
          <PasswordInput
            {...inputProps("passwordConfirm")}
            autoComplete="new-password"
            placeholder="비밀번호를 한 번 더 입력하세요"
          />
        </Field>

        <Button
          type="submit"
          size="lg"
          className="mt-2 w-full"
          loading={emailPending}
          disabled={isPending}
        >
          가입하기
        </Button>
      </form>

      <AuthDivider />

      <GoogleAuthButton
        label="Google로 가입하기"
        errorCallbackURL="/sign-up"
        disabled={isPending}
        onPendingChange={setGooglePending}
      />
    </div>
  );
}
