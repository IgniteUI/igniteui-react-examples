import { SyntheticEvent } from 'react';
import ReactDOM from 'react-dom/client';
import {
    IgrCellTemplateContext,
    IgrColumn,
    IgrColumnExportingEventArgsDetail,
    IgrExporterEventArgsDetail,
    IgrGridEditDoneEventArgsDetail,
    IgrGridEditEventArgsDetail,
    IgrGridToolbar,
    IgrGridToolbarActions,
    IgrGridToolbarExporter,
    IgrGridToolbarHiding,
    IgrGridToolbarPinning,
    IgrGridToolbarTitle,
    IgrPaginator,
    IgrRowType,
    IgrSortingExpression,
    IgrSortingOptions,
    IgrTreeGrid,
    SortingDirection,
} from 'igniteui-react-grids';
import {
    IgrAvatar,
    IgrBadge,
    IgrChip,
    IgrIcon,
    IgrIconButton,
    IgrLinearProgress,
    registerIconFromText,
} from 'igniteui-react';
import { teamWorkload, WorkloadItem } from './TeamWorkloadData';
import icons from './TeamWorkloadIcons.json';
import 'igniteui-react-grids/grids/themes/light/bootstrap.css';
import 'igniteui-webcomponents/themes/light/bootstrap.css';
import './index.css';

// The icons of the cell templates, registered from SVG text in their own collection.
for (const [name, svg] of Object.entries(icons)) {
    registerIconFromText(name, svg, 'team-workload');
}

type RatingStar = 'full' | 'half' | 'empty';

/** "1 team", "3 teams". */
function formatCount(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** Sums up one of the members' own values. */
function sum(members: WorkloadItem[], field: 'Allocated' | 'Capacity' | 'Tasks' | 'Performance'): number {
    return members.reduce((total, member) => total + (member[field] ?? 0), 0);
}

/**
 * Fills in what the grid shows but the data leaves out: the workload and status of every row, and the
 * allocated hours, capacity, tasks, performance and member count of each team and department, from the
 * members under it. Runs when the data loads and again after an edit or a delete.
 */
function updateTotals(items: WorkloadItem[]): WorkloadItem[] {
    // Returns the members under a row, or the row itself when it is a member.
    const update = (item: WorkloadItem): WorkloadItem[] => {
        const children = items.filter((child) => child.ParentID === item.ID);
        const members = item.Role ? [item] : children.flatMap(update);
        if (!item.Role) {
            item.Allocated = sum(members, 'Allocated');
            item.Capacity = sum(members, 'Capacity');
            item.Tasks = sum(members, 'Tasks');
            item.Performance = members.length ? Math.round((sum(members, 'Performance') / members.length) * 10) / 10 : 0;
            const memberCount = formatCount(members.length, 'member');
            item.Details = item.ParentID === -1 ? `${formatCount(children.length, 'team')} · ${memberCount}` : memberCount;
        }
        item.Workload = item.Capacity ? Math.round(((item.Allocated ?? 0) / item.Capacity) * 100) : 0;
        item.Status = item.Workload > 100 ? 'Overloaded' : item.Workload >= 85 ? 'At capacity' : 'Available';
        return members;
    };
    items.filter((item) => item.ParentID === -1).forEach(update);
    return items;
}

function formatHours(hours: number): string {
    return `${hours} h`;
}

function formatPercent(percent: number): string {
    return `${percent}%`;
}

function formatRating(rating: number): string {
    return rating.toFixed(1);
}

function formatWeeklyHours(hours: number[]): string {
    return hours.join(', ');
}

/** The five stars of a rating rounded to a half. */
function ratingStars(rating: number): RatingStar[] {
    const halves = Math.round(rating * 2) / 2;
    return [1, 2, 3, 4, 5].map((star) => (halves >= star ? 'full' : halves >= star - 0.5 ? 'half' : 'empty'));
}

/** A bar's height in percent of the chart, which shows 0 to 150 % of the row's capacity. */
function barHeight(hours: number, capacity: number): number {
    return capacity ? (Math.min(hours / capacity, 1.5) / 1.5) * 100 : 0;
}

function weeklyHoursLabel(hours: number[]): string {
    return `Hours worked in the last 12 weeks: ${hours.join(', ')}`;
}

/**
 * Clicks and Space/Enter stay with the buttons, so the grid does not also select the row or edit its active cell.
 * The grid gets an event before a bubbling React handler does, so this runs in the capture phase. It stops only
 * the browser's event, so that the button under the pointer still gets its own click handler.
 */
function keepFromGrid({ nativeEvent }: SyntheticEvent): void {
    if (!(nativeEvent instanceof KeyboardEvent) || nativeEvent.key === ' ' || nativeEvent.key === 'Enter') {
        nativeEvent.stopPropagation();
    }
}

/** Departments and teams show totals, so their rows don't enter edit mode (double click, Enter or F2). */
function keepTotalsReadOnly({ detail }: CustomEvent<IgrGridEditEventArgsDetail>): void {
    detail.cancel = !detail.rowData.Role;
}

/** Starts row editing in the first editable cell, the same as a double click on that cell. */
function editRow(row: IgrRowType): void {
    const grid = row.grid as IgrTreeGrid;
    const [column] = grid.visibleColumns
        .filter((c) => c.editable)
        .sort((a, b) => a.visibleIndex - b.visibleIndex);
    if (!column) {
        return;
    }
    // Activate the cell first, so that Tab, Enter and Escape work in the row as usual.
    grid.navigateTo(row.index, column.visibleIndex, ({ target }: { target: { activate(): void } }) => {
        target.activate();
        grid.getCellByKey(row.key, column.field).editMode = true;
    });
}

/**
 * Recomputes the totals and binds the data again, so that sorting and filtering see the new values. It binds
 * them to the grid itself, not through React state: a render sets every property of the grid again, which
 * would also reset its sorting and the rows the user expanded or collapsed.
 */
function refreshTotals(grid: IgrTreeGrid): void {
    grid.data = updateTotals([...grid.data]);
}

/** Deletes the row with the rows under it, and updates the totals above it. */
function deleteRow(row: IgrRowType): void {
    const grid = row.grid as IgrTreeGrid;
    grid.deleteRow(row.key);
    refreshTotals(grid);
}

/**
 * Pins Name only while the grid is at least 600 px wide: on a narrower grid, such as on a phone, the pinned column
 * would leave no room to scroll the others into view. The first state is set as the column initializes, so that the
 * grid renders it from the start. After that, the pin changes only when the width crosses 600 px, so a pin or unpin
 * from the toolbar stays until then, and in the next frame, once the grid has taken its new width. It sets the
 * column that columnInit gives: after the toolbar has changed the column, the igc-column element ignores pinned.
 */
function pinNameWhileWide({ detail: column, target }: CustomEvent<IgrColumn>): void {
    if (column.field !== 'Name') {
        return;
    }
    const grid = target as IgrTreeGrid;
    let wide = grid.offsetWidth >= 600;
    column.pinned = wide;
    new ResizeObserver(([entry]) => {
        const isWide = entry.contentRect.width >= 600;
        if (isWide !== wide) {
            wide = isWide;
            requestAnimationFrame(() => {
                column.pinned = isWide;
            });
        }
    }).observe(grid);
}

/** The Actions column holds only buttons, so it is left out of the exported file. */
function excludeActions({ detail }: CustomEvent<IgrExporterEventArgsDetail>): void {
    const exporter = detail.exporter as any;
    const columns = exporter.columnExporting.subscribe((column: IgrColumnExportingEventArgsDetail) => {
        column.cancel = column.header === 'Actions';
    });
    const ended = exporter.exportEnded.subscribe(() => {
        columns.unsubscribe();
        ended.unsubscribe();
    });
}

const data = updateTotals(teamWorkload);

// Engineering (Backend and Frontend) and Design (Product Design) start expanded. The first team of every
// other department shows its members as soon as its department is expanded.
const expansionStates = new Map(
    ['Engineering', 'Backend', 'Frontend', 'Design', 'Product Design', 'Support', 'Growth', 'Enterprise',
        'Product Management', 'Accounting', 'Logistics', 'Talent', 'Compliance', 'IT Support']
        .map((name) => [data.find((item) => item.Name === name)!.ID, true])
);

// Single sorting: sorting a column removes the sort of the one sorted before. Set before the initial
// sort, because changing the sorting options clears the sort.
const singleSort: IgrSortingOptions = { mode: 'single' };
const sorting: IgrSortingExpression[] = [{ fieldName: 'Workload', dir: SortingDirection.Desc, ignoreCase: true }];

const nameTemplate = ({ cell }: IgrCellTemplateContext) => {
    const item: WorkloadItem = cell.row.data;
    return (
        <div className="name">
            {item.Photo
                ? <IgrAvatar className="name__avatar" shape="rounded" src={item.Photo} alt="" aria-hidden="true" />
                : (
                    <IgrAvatar className="name__avatar name__avatar--group" shape="rounded" aria-hidden="true">
                        <IgrIcon className="name__icon" name={item.Icon!} collection="team-workload" />
                    </IgrAvatar>
                )}
            <div className="name__text">
                <span className="name__primary">{item.Name}</span>
                <span className="name__secondary">{item.Role ?? item.Details}</span>
            </div>
        </div>
    );
};

const statusTemplate = ({ cell }: IgrCellTemplateContext) => (
    <div className="status">
        <IgrBadge className="status__dot" data-status={cell.value} dot outlined aria-hidden="true" />
        <span className="status__text">{cell.value}</span>
    </div>
);

/**
 * Screen readers read the projects as one line of text. The chips only show them: they are inert, and their labels
 * are hidden as well, because Chrome still adds the text of an inert chip to the cell.
 */
const projectsTemplate = ({ cell }: IgrCellTemplateContext) => (
    <div className="projects">
        <span className="projects__text">{cell.value}</span>
        {(cell.value as string).split(', ').map((project) => (
            <IgrChip key={project} className="project-chip" outlined inert><span aria-hidden="true">{project}</span></IgrChip>
        ))}
    </div>
);

const workloadTemplate = ({ cell }: IgrCellTemplateContext) => (
    <div className="workload">
        <IgrLinearProgress className="workload__bar" value={cell.value} hideLabel animationDuration={0} aria-hidden="true" />
        <span className="workload__value">{formatPercent(cell.value)}</span>
    </div>
);

const weeklyHoursTemplate = ({ cell }: IgrCellTemplateContext) => {
    const hours: number[] = cell.value;
    const capacity: number = cell.row.data.Capacity;
    return (
        <div className="weekly-hours" role="img" aria-label={weeklyHoursLabel(hours)}>
            {hours.map((week, index) => (
                <span key={index} className="weekly-hours__bar" style={{ height: `${barHeight(week, capacity)}%` }} />
            ))}
        </div>
    );
};

const performanceTemplate = ({ cell }: IgrCellTemplateContext) => (
    <div className="rating" role="img" aria-label={`Rated ${formatRating(cell.value)} out of 5`}>
        {ratingStars(cell.value).map((star, index) => (
            <span key={index} className="rating__star" data-star={star}>
                <IgrIcon className="rating__outline" name="star_border" collection="team-workload" />
                <IgrIcon className="rating__fill" name="star" collection="team-workload" />
            </span>
        ))}
        <span className="rating__value" aria-hidden="true">{formatRating(cell.value)}</span>
    </div>
);

const locationTemplate = ({ cell }: IgrCellTemplateContext) => (
    <div className="location">
        <IgrIcon className="location__icon" name="location_on" collection="team-workload" aria-hidden="true" />
        <span className="location__text">{cell.value}</span>
    </div>
);

const actionsTemplate = ({ cell }: IgrCellTemplateContext) => {
    const row = cell.row;
    const item: WorkloadItem = row.data;
    return (
        <div className="actions" onClickCapture={keepFromGrid} onKeyDownCapture={keepFromGrid}>
            <IgrIconButton
                variant="flat"
                name="edit"
                collection="team-workload"
                disabled={!item.Role}
                aria-label={`Edit ${item.Name}`}
                onClickCapture={() => editRow(row)}
            />
            <IgrIconButton
                variant="flat"
                name="delete"
                collection="team-workload"
                aria-label={`Delete ${item.Name}`}
                onClickCapture={() => deleteRow(row)}
            />
        </div>
    );
};

export default function TreeGridOverviewWorkload() {
    return (
        <div className="container ig-typography">
            <div className="container fill">
                <IgrTreeGrid
                    className="workload-grid"
                    data={data}
                    primaryKey="ID"
                    foreignKey="ParentID"
                    expansionDepth={0}
                    expansionStates={expansionStates}
                    rowHeight={51}
                    rowSelection="multipleCascade"
                    rowEditable
                    allowFiltering
                    filterMode="excelStyleFilter"
                    moving
                    sortingOptions={singleSort}
                    sortingExpressions={sorting}
                    onColumnInit={pinNameWhileWide}
                    onRowEditEnter={keepTotalsReadOnly}
                    onRowEditDone={({ detail }: CustomEvent<IgrGridEditDoneEventArgsDetail>) => refreshTotals(detail.owner as IgrTreeGrid)}
                >
                    <IgrGridToolbar>
                        <IgrGridToolbarTitle>Team workload</IgrGridToolbarTitle>
                        <IgrGridToolbarActions>
                            <IgrGridToolbarHiding />
                            <IgrGridToolbarPinning />
                            <IgrGridToolbarExporter onExportStarted={excludeActions} />
                        </IgrGridToolbarActions>
                    </IgrGridToolbar>

                    <IgrColumn field="Name" header="Name" width="324px" sortable editable={false} bodyTemplate={nameTemplate} />
                    <IgrColumn field="Status" header="Status" width="139px" sortable editable={false} bodyTemplate={statusTemplate} />
                    <IgrColumn field="Projects" header="Projects" width="150px" sortable editable={false} bodyTemplate={projectsTemplate} />
                    <IgrColumn field="Remote" header="Remote" dataType="boolean" width="116px" sortable editable={false} />
                    <IgrColumn
                        field="Workload"
                        header="Workload"
                        dataType="number"
                        headerClasses="text-header"
                        width="176px"
                        sortable
                        editable={false}
                        formatter={formatPercent}
                        bodyTemplate={workloadTemplate}
                    />
                    <IgrColumn field="Allocated" header="Allocated" dataType="number" width="128px" sortable editable formatter={formatHours} />
                    <IgrColumn field="Capacity" header="Capacity" dataType="number" width="128px" sortable editable={false} formatter={formatHours} />
                    <IgrColumn
                        field="WeeklyHours"
                        header="Weekly hours"
                        width="148px"
                        filterable={false}
                        editable={false}
                        formatter={formatWeeklyHours}
                        bodyTemplate={weeklyHoursTemplate}
                    />
                    <IgrColumn field="Tasks" header="Tasks" dataType="number" width="104px" sortable editable={false} />
                    <IgrColumn
                        field="Performance"
                        header="Performance"
                        dataType="number"
                        headerClasses="text-header"
                        width="164px"
                        sortable
                        editable={false}
                        formatter={formatRating}
                        bodyTemplate={performanceTemplate}
                    />
                    <IgrColumn field="Location" header="Location" width="132px" sortable editable={false} bodyTemplate={locationTemplate} />
                    <IgrColumn header="Actions" width="84px" filterable={false} editable={false} bodyTemplate={actionsTemplate} />

                    <IgrPaginator perPage={50} selectOptions={[5, 10, 15, 25, 50]} />
                </IgrTreeGrid>
            </div>
        </div>
    );
}

// rendering above component in the React DOM
const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<TreeGridOverviewWorkload />);
