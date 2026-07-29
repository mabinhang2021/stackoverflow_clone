"use client";
import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Image from "next/image";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { deleteUserQuestions } from "@/lib/actions/question.action";
import { deleteUserAnswers } from "@/lib/actions/answer.action";
interface Props {
  type: string;
  itemId: string;
}

const EditDeleteAction = ({ type, itemId }: Props) => {
  
    const router = useRouter()
  
    const handleEdit = async () => {
        router.push(`/questions/${itemId}/edit`)


  };
  const handleDelete = async()=>{
    if(type === "Question"){
        //call api function to delete question

        await deleteUserQuestions({questionId:itemId})
        toast({
            title:"question deleted",
            description:"your question has been deleted"
        })
    }else if (type === "Answer"){
        //call api to delete answer
        await deleteUserAnswers({answerId:itemId})
        toast({
            title:"Answer deleted",
            description:"Your answer has been deleted"
        })
    }
  }

  return (
    <div className={`flex items-center justify-end gap-3 max-sm:w-full ${type==="Answer" &&"gap-0 justify-center"}`}>
      EditDeleteAction
      {type === "Question" && (
        <Image
          src="/icons/edit.svg"
          alt="edit"
          width={14}
          height={14}
          className="cursor-pointer object-contain"
          onClick={handleEdit}
        />
      )}
      <AlertDialog>
        <AlertDialogTrigger
        className="cursor-pointer"
        >
          <Image 
            src="/icons/trash.svg"
            alt="trash"
            width={14}
            height={14}
          />
        </AlertDialogTrigger>
        <AlertDialogContent
            className="background-light800_dark300"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              {" "} {type==="Question"?"question":"answer"} from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn">Cancel</AlertDialogCancel>
            <AlertDialogAction
                className="!border-primary-100 !bg-primary-500 !text-light-700"
                onClick={handleDelete}
            >Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EditDeleteAction;
