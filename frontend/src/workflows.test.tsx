import {beforeEach,describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {BoardPanel} from './BoardPanel';
import {GroupPanel} from './GroupPanel';
import {AnalysisPanel} from './AnalysisPanel';
import {Group} from './types';
import {request} from './api';
vi.mock('./api',()=>({request:vi.fn()}));
const baseGroup:Group={id:'',repository:'',workflow:'',job:'',test:'',canonical:'',classification:'',occurrences:[],failure_count:0,failed_job_minutes:0,estimated_investigation_minutes:0,estimated_impact_minutes:0,flaky_candidate:false,scope_failure_rate:0,scope_failure_rate_ci95:[],observed_outcomes:0,mixed_commit_evidence:[],triage:{status:'',owner:'',note:'',revision:0},first_seen:'',last_seen:''};
let setSelectedGroup: Group | null = null;
const setSelected: React.Dispatch<React.SetStateAction<Group | null>> = (g: Group | null) => { setSelectedGroup = g; };
beforeEach(()=>vi.resetAllMocks());
describe('CI workflows',()=>{
 it('imports structured JSON and distinguishes idempotent replay',async()=>{
  vi.mocked(request).mockResolvedValue({id:'r1',replayed:true});const changed=vi.fn();render(<ImportPanel onImported={changed}/>);
  fireEvent.click(screen.getByText('Import run'));
  expect(await screen.findByText(/Identical run already retained/)).toBeInTheDocument();expect(changed).toHaveBeenCalledOnce();expect(request).toHaveBeenCalledWith('/api/runs','POST',expect.objectContaining({external_id:'build-101'}));
 });
 it('rejects invalid JSON before contacting the API',async()=>{
  render(<ImportPanel onImported={vi.fn()}/>);fireEvent.change(screen.getByLabelText('Run JSON'),{target:{value:'not JSON'}});fireEvent.click(screen.getByText('Import run'));
  await screen.findByRole('alert');expect(request).not.toHaveBeenCalled();
 });
 it('preserves revision conflict feedback without reporting success',async()=>{
  vi.mocked(request).mockRejectedValue(new Error('Triage changed; reload'));const saved=vi.fn();render(<GroupPanel group={baseGroup} editable onSaved={saved} onClose={vi.fn()}/>);
  fireEvent.change(screen.getByLabelText('Reason for this change'),{target:{value:'Investigating network failures'}});fireEvent.click(screen.getByText('Save triage'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Triage changed; reload');expect(saved).not.toHaveBeenCalled();
 });
 it('keeps read-only triage fields disabled',()=>{
  render(<GroupPanel group={baseGroup} editable={false} onSaved={vi.fn()} onClose={vi.fn()}/>);expect(screen.getByLabelText('Owner')).toBeDisabled();expect(screen.queryByText('Save triage')).not.toBeInTheDocument();
 });
 it('requires explicit consent before sending evidence to a model',async()=>{
  vi.mocked(request).mockResolvedValue({suggestions:[]});render(<AnalysisPanel repository="demo/app" branch="main" editable/>);
  expect(screen.getByText('Request advice')).toBeDisabled();fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(screen.getByText('Request advice'));
  await waitFor(()=>expect(request).toHaveBeenCalledWith('/api/advice?repository=demo%2Fapp&branch=main','POST',{consent:true}));
 });
 describe('BoardPanel > GroupPanel interaction',()=>{
  const testGroups:Group[]=[
   {...baseGroup,id:'g1',repository:'demo/app',workflow:'CI',job:'test1',test:'checkout',triage:{status:'new',owner:'',note:'Check the connection pool',revision:0}},
   {...baseGroup,id:'g2',repository:'demo/service',workflow:'CD',job:'build',test:'deploy',triage:{status:'investigating',owner:'Alan',note:'Check the connection pool',revision:1}},
  ];
  it('opens GroupPanel when clicking a group in the board',async()=>{
   const reportProp = {groups: testGroups,summary:{runs:5,jobs:10,outcomes:{},failed_job_minutes:0,failure_groups:2,total_job_minutes:0,limitations:[]}};const onSaved=vi.fn();const onClose=vi.fn();render(<BoardPanel report={reportProp} selected={null} setSelected={vi.fn()} editable={true} exportReport={vi.fn()} />);
   fireEvent.click(screen.getByText('test1'));
   await waitFor(()=>expect(onSaved).not.toHaveBeenCalled());
   await waitFor(()=>expect(screen.getByText('Check the connection pool')).toBeInTheDocument());
   fireEvent.click(screen.getByText('Close detail'));
   await waitFor(()=>expect(onClose).toHaveBeenCalled());
  });
  it('clears selection and returns to list view when closing the panel via save',async()=>{
   const reportProp = {groups: testGroups,summary:{runs:5,jobs:10,outcomes:{},failed_job_minutes:0,failure_groups:2,total_job_minutes:0,limitations:[]}};render(<BoardPanel report={reportProp} selected={testGroups[0]} setSelected={vi.fn()} editable={true} exportReport={vi.fn()} />);
   await waitFor(()=>expect(screen.getByText('Check the connection pool')).toBeInTheDocument());
   fireEvent.click(screen.getByText('Save triage'));
   await waitFor(()=>expect(screen.queryByText('Check the connection pool')).not.toBeInTheDocument());
   await waitFor(()=>expect(onSaved).toHaveBeenCalled());
  });
 });
});
