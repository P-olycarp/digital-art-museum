import { Artwork } from '../types/artwork';

export type RootStackParamList = {
  MainTabs: undefined;
  ArtworkDetail: { artwork: Artwork };
  Search: undefined;
};

export type TabParamList = {
  Museum: undefined;
  Mediums: undefined;
  Collections: undefined;
  History: undefined;
};
