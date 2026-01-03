import React, { useEffect } from 'react';
import { switchTab } from '../../../features/item/itemSlice';
import { QuestionRender } from '../questionRender';
import { useDispatch } from 'react-redux';

export function Repeat() {
    const dispatch = useDispatch();
    
    useEffect(() => {
        console.log('=== REPEAT COMPONENT MOUNTED ===');
        dispatch(switchTab("REPEAT"));
    }, [dispatch]);

    return (
        <QuestionRender />
    );
}
