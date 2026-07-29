"use client";
import { toast } from "@/hooks/use-toast";
import { toggleSaveQuestion } from "@/lib/actions/collection.action";
import { useSession } from "next-auth/react";
import Image from "next/image";
import React, { use } from "react";

const SaveQuestion = ({
  questionId,
  hasSavedQuestionPromise,
}: {
  questionId: string;
  hasSavedQuestionPromise: Promise<ActionResponse<{ saved: boolean }>>;
}) => {
  const session = useSession();

  const userId = session?.data?.user?.id;
  const { data } = use(hasSavedQuestionPromise);

  const { saved } = data || {};

  const [isSaved, setIsSaved] = React.useState(saved);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSaveQuestion = async () => {
    if (isLoading) return;
    if (!userId)
      return toast({
        title: "You need to be logged in to save a question",
        description: "Please login to save this question",
        variant: "destructive",
      });

    setIsLoading(true);
    try {
      const { success, data, error } = await toggleSaveQuestion({ questionId });
      if (!success) throw new Error(error?.message || "Something went wrong");

      setIsSaved(data?.saved ?? false);

      toast({
        title: data?.saved ? "Question saved" : "Question unsaved",
      });
    } catch (error) {
      toast({
        title: "Something went wrong",
        description:
          error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Image
      src={isSaved ? "/icons/star-filled.svg" : "/icons/star-red.svg"}
      width={18}
      height={18}
      alt="save question"
      className={`cursor-pointer ${isLoading && "opacity-50"}`}
      aria-label="save question"
      onClick={handleSaveQuestion}
    />
  );
};

export default SaveQuestion;
