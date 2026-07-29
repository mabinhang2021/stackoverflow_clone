"use client";
import { AskQuestionSchema } from "@/lib/validations";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { Form } from "../ui/form";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../ui/field";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

import { MDXEditorMethods } from "@mdxeditor/editor";
import dynamic from "next/dynamic";
import "@mdxeditor/editor/style.css";
import z from "zod";
import TagCard from "../cards/TagCard";
import { createQuestion, editQuestion } from "@/lib/actions/question.action";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { RefreshCcw } from "lucide-react";
import Question from "@/database/question.model";

const Editor = dynamic(() => import("@/components/editor"), {
  ssr: false,
});

interface Params{
  question?:Question,
  isEdit?:boolean
}

const QuestionForm = ({question,isEdit = false}:Params) => {
  const router = useRouter();
  const editorRef = useRef<MDXEditorMethods>(null);

  const form = useForm<z.infer<typeof AskQuestionSchema>>({
    resolver: zodResolver(AskQuestionSchema),
    defaultValues: {
      title: question?.title ||"" ,
      content: question?.content ||"",
      tags:question?.tags.map((tag)=>tag.name) || [],
    },
  });

  const handleInputKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    field: { value: string[] },
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const tagInput = e.currentTarget.value.trim();
      if (tagInput && tagInput.length < 15 && !field.value.includes(tagInput)) {
        form.setValue("tags", [...field.value, tagInput]);
        e.currentTarget.value = "";
        form.clearErrors("tags");
      } else if (tagInput.length >= 15) {
        form.setError("tags", {
          type: "manual",
          message: "Tag should be less than 15 characters",
        });
      } else if (field.value.includes(tagInput)) {
        form.setError("tags", {
          type: "manual",
          message: "Tag already exists",
        });
      }
    }
  };

  const handleTagRemove = (tag: string, field: { value: string[] }) => {
    const newTags = field.value.filter((t) => t !== tag);
    form.setValue("tags", newTags);
    if (newTags.length === 0) {
      form.setError("tags", {
        type: "manual",
        message: "At least one tag is required",
      });
    }
  };

  const handleCreateQuestion = async (
    data: z.infer<typeof AskQuestionSchema>,
  ) => {
    if(isEdit && question){
      const result = await editQuestion({questionId:question?._id,...data})
      if (result.success) {
        toast({
          title: "Success",
          description: "Question updated successfully",
        });
        const parsedData = result.data;
        router.push(`/question/${parsedData?._id}`);
      } else {
        toast({
          title: `Error ${result.status || ""}`,
          description: result.error?.message || "Something went wrong",
          variant: "destructive",
        });
      }
      return
    }

    const result = await createQuestion(data);
    if (result.success) {
      toast({
        title: "Success",
        description: "Question created successfully",
      });
      const parsedData = result.data;
      router.push(`/question/${parsedData?._id}`);
    } else {
      toast({
        title: `Error ${result.status || ""}`,
        description: result.error?.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleCreateQuestion)}
        className="flex w-full flex-col gap-10"
      >
        <FieldGroup>
          <Controller
            name="title"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                className="flex w-full flex-col"
              >
                <FieldLabel
                  htmlFor="title-input"
                  className="paragraph-semibold text-dark400_light800"
                >
                  Question Title <span className="text-primary-500">*</span>
                </FieldLabel>
                <Input
                  {...field}
                  id="title-input"
                  aria-invalid={fieldState.invalid}
                  className="paragraph-regular background-light700_dark300 light-border-2 text-dark-300_light900 min-h-[56px] border no-focus"
                />
                <FieldDescription className="body-regular text-light-500 mt-2.5">
                  Be specific and imagine you're asking a question to another
                  person.
                </FieldDescription>
                {fieldState.error && (
                  <FieldError className="text-red-500 text-sm mt-1">
                    {fieldState.error.message}
                  </FieldError>
                )}
              </Field>
            )}
          />

          <Controller
            name="content"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                className="flex w-full flex-col"
              >
                <FieldLabel
                  htmlFor="content-input"
                  className="paragraph-semibold text-dark400_light800"
                >
                  Detailed explanation of your problem?{" "}
                  <span className="text-primary-500">*</span>
                </FieldLabel>
                <Editor
                  value={field.value}
                  editorRef={editorRef}
                  fieldChange={field.onChange}
                />
                <FieldDescription className="body-regular text-light-500 mt-2.5">
                  Introduce the problem and expand on what you put in the title.
                  Minimum 20 characters.
                </FieldDescription>
                {fieldState.error && (
                  <FieldError className="text-red-500 text-sm mt-1">
                    {fieldState.error.message}
                  </FieldError>
                )}
              </Field>
            )}
          />

          <Controller
            name="tags"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                className="flex w-full flex-col"
              >
                <FieldLabel
                  htmlFor="tags-input"
                  className="paragraph-semibold text-dark400_light800"
                >
                  Tags <span className="text-primary-500">*</span>
                </FieldLabel>
                <div>
                  <Input
                    placeholder="Add tags..."
                    id="tags-input"
                    aria-invalid={fieldState.invalid}
                    className="paragraph-regular background-light700_dark300 light-border-2 text-dark-300_light900 no-focus min-h-[56px] border"
                    onKeyDown={(e) => handleInputKeyDown(e, field)}
                  />
                  {field.value.length > 0 && (
                    <div className="flex-start mt-2.5 flex-wrap gap-2.5">
                      {field.value.map((tag: string) => (
                        <TagCard
                          key={tag}
                          _id={tag}
                          name={tag}
                          compact
                          remove
                          isButton
                          handleRemove={() => handleTagRemove(tag, field)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <FieldDescription className="body-regular text-light-500 mt-2.5">
                  Add up to 5 tags to describe what your question is about.
                  Start typing to see suggestions.
                </FieldDescription>
                {fieldState.error && (
                  <FieldError className="text-red-500 text-sm mt-1">
                    {fieldState.error.message}
                  </FieldError>
                )}
              </Field>
            )}
          />
        </FieldGroup>
        <div className="mt-16 flex justify-end">
          <Button
            className="primary-gradient w-fit !text-light-900"
            type="submit"
          >
            {isEdit ? "Edit" : "Ask A Question"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default QuestionForm;
