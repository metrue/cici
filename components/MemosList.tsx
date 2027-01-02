"use client";

import "katex/dist/katex.min.css";

import { useCallback, useEffect, useRef, useState } from "react";
import Masonry from "react-masonry-css";

import { Memo } from "@/lib/types";
import { MemoCard } from "./MemoCard";
import { MEMOS_PAGE_SIZE } from "@/lib/utils";
import { graphql } from "@/lib/graphql";
import { useCanEdit } from "./EditContext";

const MEMOS_QUERY = `query Memos($offset: Int, $limit: Int) {
  memos(offset: $offset, limit: $limit) { id content timestamp image latitude longitude city street }
}`;

const breakpointColumns = {
  default: 2,
  768: 1, // single column under md breakpoint
};

export default function PublicMemosList({
  memos: firstPage,
  hasMore: firstPageHasMore,
}: {
  memos: Memo[];
  hasMore: boolean;
}) {
  const [memos, setMemos] = useState(firstPage);
  const [hasMore, setHasMore] = useState(firstPageHasMore);
  const [deletingMemoId, setDeletingMemoId] = useState<string | null>(null);
  const nextPageTrigger = useRef<HTMLDivElement>(null);
  const loading = useRef(false);
  const canEdit = useCanEdit();

  // The page is the same for every visitor and can be a minute old. Whoever
  // can edit gets the memos as they are now, so a saved change shows at once.
  useEffect(() => {
    if (!canEdit) return;
    graphql(MEMOS_QUERY, { offset: 0, limit: MEMOS_PAGE_SIZE })
      .then((data) => {
        setMemos(data.memos);
        setHasMore(data.memos.length === MEMOS_PAGE_SIZE);
      })
      .catch((error) => console.error("Error loading the current memos:", error));
  }, [canEdit]);

  const loadNextPage = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      const data = await graphql(MEMOS_QUERY, { offset: memos.length, limit: MEMOS_PAGE_SIZE });
      // A memo added or removed since the last page shifts the offsets.
      setMemos((loaded) => {
        const loadedIds = new Set(loaded.map((memo) => memo.id));
        return [...loaded, ...data.memos.filter((memo: Memo) => !loadedIds.has(memo.id))];
      });
      setHasMore(data.memos.length === MEMOS_PAGE_SIZE);
    } catch (e) {
      console.error(`error loading memos: ${e}`);
    } finally {
      loading.current = false;
    }
  }, [memos.length]);

  useEffect(() => {
    const trigger = nextPageTrigger.current;
    if (!hasMore || !trigger) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadNextPage();
      },
      { rootMargin: '800px' },
    );
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [hasMore, loadNextPage]);

  const handleDelete = async (id: string) => {
    try {
      setDeletingMemoId(id);

      await graphql(
        `mutation DeleteMemo($id: String!) {
          deleteMemo(id: $id)
        }`,
        { id },
      );

      setMemos((loaded) => loaded.filter((memo) => memo.id !== id))
    } catch (e) {
      console.error(`error delete memo: ${e}`)
    } finally {
      setDeletingMemoId(null);
    }
  }


  if (memos.length === 0) {
    return (
      <div className='flex flex-col items-center mt-16 space-y-6'>
        <div className='text-center space-y-3'>
          <h2 className='text-2xl font-semibold text-gray-900'>No memos yet</h2>
          <p className='text-gray-500 max-w-md'>Capture quick thoughts and moments by creating your first memo.</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <Masonry
        breakpointCols={breakpointColumns}
        className="memos-masonry"
        columnClassName="memos-masonry-col"
      >
        {memos.map((memo) => (
          <div key={memo.id} className="mb-4">
            <MemoCard
              memo={memo}
              onDelete={handleDelete}
              isDeleting={deletingMemoId === memo.id}
            />
          </div>
        ))}
      </Masonry>
      {hasMore && <div ref={nextPageTrigger} aria-hidden="true" />}
    </>
  );
}
