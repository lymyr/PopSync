import { useState } from "react";
import HeaderSection from "../../components/HeaderSection";
import WatchGroupListContext, { type WatchGroup } from "../../features/watchGroup/contexts/WatchGroupListContext";
import WatchGroupForm from "./components/WatchGroupForm";
import WatchGroupList from "./components/WatchGroupList";

export default function WatchGroup() {
    const [watchGroups, setWatchGroups] = useState<WatchGroup[]>([])
    return (
            <WatchGroupListContext value={{watchGroups, setWatchGroups}}>
                <HeaderSection title="Create New Group" >
                    <WatchGroupForm />
                </HeaderSection>
                <HeaderSection title="Current Groups">
                    <WatchGroupList />
                </HeaderSection>
            </WatchGroupListContext>
      
    )
}