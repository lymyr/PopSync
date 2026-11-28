import { Outlet } from "react-router";
import Posts from "../../components/posts/Posts";
import ReviewForm from "../../components/posts/ReviewForm";

export default function Timeline() {
    // todo: find a way to fetch ONLY the comments if a post was clicked
    return (
        <>
            <h1 className="hidden-visually">Timeline Page</h1>
            <ReviewForm />
            <Posts />
            <Outlet />
        </>
    )
}