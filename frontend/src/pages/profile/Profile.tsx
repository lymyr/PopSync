import { useParams } from "react-router";
import HeaderSection from "../../components/HeaderSection";
import SectionText from "../../components/SectionText";
import Posts from "../../components/posts/Posts";
import AccountManagement from "./components/AccountManagement";
import ProfileInfo from "./components/ProfileInfo";
import removeNullType from "../../features/generic/utils/removeNullType";
import { useContext } from "react";
import UserContext from "../../features/auth/contexts/UserContext";

export default function Profile() {
    const params = useParams()
    const userId = params.id
    if (userId === undefined)
        throw new Error("userId params is undefined")
    const {user} = removeNullType(useContext(UserContext))
    

    return (
        <HeaderSection title="Profile">
            <ProfileInfo userId={userId}/>
            { user?.id.toString() === userId && <AccountManagement /> }
            
            <section>
                <h2>Posts</h2>
                <Posts />
                <SectionText text="No posts yet..."/>
            </section>
        </HeaderSection>
    )
}