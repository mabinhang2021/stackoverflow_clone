"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Controller,
  DefaultValues,
  FieldValues,
  Path,
  useForm,
} from "react-hook-form";

import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { ZodType } from "zod";
import Link from "next/link";
import ROUTES from "@/constants/routes";
import {toast} from "@/hooks/use-toast"
import { useRouter } from "next/navigation";


interface AuthFormProps<T extends FieldValues> {
  schema: ZodType<T>;
  defaultValues: T;
  onSubmit: (data: T) => Promise<ActionResponse>;
  formType: "SIGN_IN" | "SIGN_UP";
}

const AuthForm = <T extends FieldValues>({
   schema,
   defaultValues,
   formType,
   onSubmit,
 }: AuthFormProps<T>) => {
  const router = useRouter();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema as z.ZodTypeAny),
    defaultValues: defaultValues as DefaultValues<T>,
  });

  const handleSubmit = async (data: z.infer<typeof schema>) => {
    //todo:
    const result = (await onSubmit(data)) as ActionResponse
    if(result?.success){
      toast({
        title:"Success",
        description:
        formType === "SIGN_IN" ? "signed in success": "signed up success"
      })
      router.push(ROUTES.HOME);
    }else{
      toast({
        title:`Error ${result?.status}`,
        description:result?.error?.message,
        variant:"destructive"
      })
    }
    
  };

  const buttonText = formType === "SIGN_IN" ? "Sign In" : "Sign Up";

  return (
    <Card className="w-full sm:max-w-md">
      <CardContent>
        <form
          id="form-rhf-input"
          className="mt-10 space-y-6"
          onSubmit={form.handleSubmit(handleSubmit)}
        >
{Object.keys(defaultValues).map((field) => (
            <FieldGroup key={field}>
              <Controller
                name={field as Path<z.infer<typeof schema>>}
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="flex w-full flex-col gap-2.5">
                    <FieldLabel
                      htmlFor={`form-rhf-input-${field.name}`}
                      className="paragraph-medium text-dark400_light700"
                    >
                      {field.name === "email"
                        ? "Email Address"
                        : field.name.charAt(0).toUpperCase() +
                          field.name.slice(1)}
                    </FieldLabel>
                    <Input
                      {...field}
                      id={`form-rhf-input-${field.name}`}
                      aria-invalid={fieldState.invalid}
                      type={field.name === "password" ? "password" : "text"}
                      className="paragraph-regular background-light900_dark300 light-border-2 text-dark-300 light-700 no-focus min-h-12 "
                    />

                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </div>
                )}
              />
            </FieldGroup>
          ))}

          <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="primary-gradient paragraph-medium min-h-12 w-full rounded-2 px-4 py-3 font-inter !text-light-900"
            >
              {form.formState.isSubmitting
                ? buttonText === "Sign In"
                  ? "Signing In..."
                  : "Signing Up..."
                : buttonText}
            </Button>

            {formType === "SIGN_IN" ? (
              <p>
                Don&apos;t have an account?{""}
                <Link
                  href={ROUTES.SIGN_UP}
                  className="paragraph-semibold primary-text-gradient"
                >
                  Sign UP
                </Link>
              </p>
            ) : (
              <p>
                Already have an account?{""}
                <Link
                  href={ROUTES.SIGN_IN}
                  className="paragraph-semibold primary-text-gradient"
                >
                  Sign in
                </Link>
              </p>
            )}
          </form>
        </CardContent>
    </Card>
  );
};
export default AuthForm;
