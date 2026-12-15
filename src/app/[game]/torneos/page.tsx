import {redirect} from "next/navigation";
export default async function Portada({params}:{params:Promise<{game:string}>}) {
  redirect("/"+(await params).game+"#torneos");
}
