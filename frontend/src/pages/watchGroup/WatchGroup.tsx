import HeaderSection from "../../components/HeaderSection";
import WatchGroupForm from "./components/WatchGroupForm";
import WatchGroupList from "./components/WatchGroupList";

export default function WatchGroup() {
    return (
        <>
            <HeaderSection title="Create New Group" >
                <WatchGroupForm />
            </HeaderSection>
            <HeaderSection title="Current Groups">
                <WatchGroupList />
            </HeaderSection>
        </>
    )
}