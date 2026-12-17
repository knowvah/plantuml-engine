/**
 * ELK's `NullElkProgressMonitor`, the monitor upstream passes to every layout
 * (proxy `core/util/NullElkProgressMonitor.java:8` instantiates
 * `org.eclipse.elk.core.util.NullElkProgressMonitor`; eeb D7). elk-engine
 * exports the interface but not this class, so it is ported here, 1:1.
 */
import type { IElkProgressMonitor } from '@knowvah/elk-engine';

/**
 * Java returns `null` from these getters; elk-engine's `IElkProgressMonitor`
 * types them non-null, so the faithful `null` is cast at these sites only.
 */
const NULL_RESULT = null as never;

/**
 * An implementation of `IElkProgressMonitor` which does not do anything. The
 * only method which returns something sensible is `subTask`, which returns
 * the instance it was called on.
 *
 * @see ~/git/knowvah/elk/plugins/org.eclipse.elk.core/src/org/eclipse/elk/core/util/NullElkProgressMonitor.java:29-123
 */
export class NullElkProgressMonitor implements IElkProgressMonitor {
  isCanceled(): boolean {
    return false;
  }

  begin(_name: string, _totalWork: number): boolean {
    return false;
  }

  worked(_work: number): void {}

  done(): void {}

  isRunning(): boolean {
    return false;
  }

  getTaskName(): string {
    return NULL_RESULT;
  }

  subTask(_work: number): IElkProgressMonitor {
    return this;
  }

  getSubMonitors(): IElkProgressMonitor[] {
    return NULL_RESULT;
  }

  getParentMonitor(): IElkProgressMonitor | null {
    return null;
  }

  isLoggingEnabled(): boolean {
    return false;
  }

  isLogPersistenceEnabled(): boolean {
    return false;
  }

  log(_object: unknown): void {}

  getLogs(): string[] {
    return NULL_RESULT;
  }

  /** Both Java overloads, `logGraph(ElkNode, String)` and `logGraph(Object, String, Type)`. */
  logGraph(_graph: unknown, _tag: string): void {}

  getLoggedGraphs(): ReturnType<IElkProgressMonitor['getLoggedGraphs']> {
    return NULL_RESULT;
  }

  /** Java's returns a `Path`, and ELK's JavaScript build excludes it (`:106-111`); null either way. */
  getDebugFolder(): string | null {
    return null;
  }

  isExecutionTimeMeasured(): boolean {
    return false;
  }

  getExecutionTime(): number {
    return 0;
  }
}
