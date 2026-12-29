import type {Metadata} from "next";
import {StudentAccount} from "@/components/student/StudentAccount";
export const metadata:Metadata={title:"Espace étudiant — NetLEARN"};
export default async function AccountPage({searchParams}:{searchParams:Promise<{confirmation?:string|string[]}>}){
 const {confirmation}=await searchParams;
 return <StudentAccount confirmation={confirmation==="confirmed"?"confirmed":confirmation==="failed"?"failed":undefined}/>;
}
