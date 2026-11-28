import { ResponseStatus } from "@/types/server";

export const createSuccessResponse = <T>(
  { message }: ResponseStatus,
  data?: T,
) => {
  if (!data) {
    return {
      success: true,
      message,
    };
  }

  return {
    success: true,
    message,
    data,
  };
};
