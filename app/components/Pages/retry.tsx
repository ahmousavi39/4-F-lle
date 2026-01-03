import React, { useEffect } from 'react';
import { switchTab } from '../../../features/item/itemSlice';
import { QuestionRender } from '../questionRender';
import { useDispatch } from 'react-redux';

export function Retry() {
    const dispatch = useDispatch();
    
    useEffect(() => {
        console.log('=== RETRY COMPONENT MOUNTED ===');
        dispatch(switchTab("RETRY"));
    }, [dispatch]);

    return (
        <QuestionRender />
    );
}
