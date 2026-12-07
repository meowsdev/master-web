export interface DivisionOption {
  id: number;
  name: string;
  bnName: string;
}

export interface DistrictOption {
  id: number;
  name: string;
  bnName: string;
  /** Its division (newer servers send it). */
  divisionId?: number;
}

export interface UpazilaOption {
  id: number;
  name: string;
  bnName: string;
  districtId: number;
}
