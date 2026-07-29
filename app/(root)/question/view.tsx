"use client"

import { toast } from "@/hooks/use-toast";
import { incrementViews } from "@/lib/actions/question.action";
import { useEffect } from "react";

const View = ({questionId}:{questionId:string}) => {
    const handleIncrement = async()=>{
        const result = await incrementViews({questionId})
        if(result.success){
            // Do something on success
            toast({
                title:"success",
                description:"View count incremented"
            })
        }else{
            toast({
                title:"Error",
                description:result.error?.message || "Failed to increment view count",
                variant:"destructive"
            })
        }
    }

    useEffect(()=>{
        handleIncrement();
    },[])

    return null;
}
export default View;