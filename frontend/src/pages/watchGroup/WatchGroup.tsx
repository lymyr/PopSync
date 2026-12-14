import { useState } from "react";
import HeaderSection from "../../components/HeaderSection";
import WatchGroupListContext from "../../features/watchGroup/contexts/WatchGroupListContext";
import WatchGroupForm from "./components/WatchGroupForm";
import WatchGroupList from "./components/WatchGroupList";
import WatchGroupInvites from "./components/WatchGroupInvites";
import type { WatchGroup } from "../../types/watchGroup/WatchGroup";

export default function WatchGroup() {
    const [watchGroups, setWatchGroups] = useState<WatchGroup[]>([])
    return (
            <WatchGroupListContext value={{watchGroups, setWatchGroups}}>
                <HeaderSection title="Watch Group Invites" >
                    <WatchGroupInvites />
                </HeaderSection>
                <HeaderSection title="Create New Group" >
                    <WatchGroupForm />
                </HeaderSection>
                <HeaderSection title="Current Groups">
                    <WatchGroupList />
                </HeaderSection>
            </WatchGroupListContext>
      
    )
}